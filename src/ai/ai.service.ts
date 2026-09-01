import { createHash } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  Logger,
  Optional,
} from '@nestjs/common';
import { CoursesService } from '../courses/courses.service';
import { ExerciseType } from '../courses/schemas/exercise.schema';
import { ProgressService } from '../progress/progress.service';
import { RateLimiter, TtlCache } from './ai-cache.util';
import { GeminiClient } from './gemini.client';
import { SYSTEM_PROMPTS } from './prompts/system-prompts';
import {
  CodeEvaluation,
  DifficultySuggestion,
  NextDifficulty,
  PersonalizedStatement,
  ProgressiveHint,
} from './ai.types';

const DIFFICULTIES: NextDifficulty[] = ['easier', 'same', 'harder'];

export interface AiServiceOverrides {
  cache?: TtlCache<string>;
  limiter?: RateLimiter;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly cache: TtlCache<string>;
  private readonly limiter: RateLimiter;

  constructor(
    private readonly gemini: GeminiClient,
    private readonly coursesService: CoursesService,
    private readonly progressService: ProgressService,
    @Optional() overrides: AiServiceOverrides = {},
  ) {
    this.cache = overrides.cache ?? new TtlCache<string>();
    this.limiter = overrides.limiter ?? new RateLimiter();
  }

  // 1 -----------------------------------------------------------------------
  /** Reescribe el enunciado según la profesión del usuario. */
  async personalizeStatement(
    userId: string,
    exerciseId: string,
    profession: string,
  ): Promise<PersonalizedStatement> {
    const exercise = await this.coursesService.getExercise(exerciseId);
    const generic = exercise.prompt as string;
    const prof = (profession ?? '').trim();
    const p = SYSTEM_PROMPTS.personalizeStatement;

    if (!prof) {
      return { prompt: generic, personalized: false, source: 'fallback' };
    }

    const cacheKey = `personalize:${exerciseId}:${prof.toLowerCase()}`;
    const text = await this.callWithCache(userId, cacheKey, () =>
      this.gemini.generate({
        system: p.text,
        user: JSON.stringify({ enunciadoGenerico: generic, profesion: prof }),
        temperature: 0.6,
      }),
    );

    if (!text) {
      return { prompt: generic, personalized: false, source: 'fallback' };
    }
    return {
      prompt: text,
      personalized: true,
      source: 'ai',
      promptVersion: p.version,
    };
  }

  // 2 -----------------------------------------------------------------------
  /** Pista progresiva (nivel 1 sutil → 3 casi la solución). */
  async progressiveHint(
    userId: string,
    exerciseId: string,
    level: number,
  ): Promise<ProgressiveHint> {
    const exercise = await this.coursesService.getExercise(exerciseId);
    const p = SYSTEM_PROMPTS.progressiveHint;
    const fallbackHint =
      (exercise.feedback as string | undefined) ??
      'Vuelve a leer el enunciado y compara paso a paso con el ejemplo del ejercicio.';

    const cacheKey = `hint:${exerciseId}:${level}`;
    const text = await this.callWithCache(userId, cacheKey, () =>
      this.gemini.generate({
        system: p.text,
        user: JSON.stringify({
          enunciado: exercise.prompt,
          solucionReferencia: exercise.solutionCode ?? null,
          salidaEsperada: exercise.expectedOutput ?? null,
          nivelPista: level,
        }),
        temperature: 0.5,
      }),
    );

    if (!text) {
      return { hint: fallbackHint, level, source: 'fallback' };
    }
    return { hint: text, level, source: 'ai', promptVersion: p.version };
  }

  // 3 -----------------------------------------------------------------------
  /** Sugiere la dificultad del siguiente ejercicio. */
  async suggestNextDifficulty(
    userId: string,
    accuracyOverride?: number,
  ): Promise<DifficultySuggestion> {
    let accuracy = accuracyOverride ?? null;
    let attempts = 0;
    if (accuracy === null) {
      const stats = await this.progressService.getStats(userId);
      attempts = stats.attempts.total;
      accuracy =
        attempts > 0
          ? Math.round((stats.attempts.correct / attempts) * 100)
          : null;
    }

    const heuristic = this.difficultyHeuristic(accuracy);
    const p = SYSTEM_PROMPTS.suggestDifficulty;

    const cacheKey = `difficulty:${userId}:${accuracy ?? 'na'}`;
    const raw = await this.callWithCache(
      userId,
      cacheKey,
      () =>
        this.gemini.generate({
          system: p.text,
          user: JSON.stringify({
            porcentajeAciertos: accuracy,
            intentos: attempts,
          }),
          json: true,
          temperature: 0.2,
        }),
      60 * 1000, // TTL corto: cambia con el progreso
    );

    const parsed = raw
      ? this.parseJson<{ difficulty?: string; rationale?: string }>(raw)
      : null;
    if (
      parsed &&
      DIFFICULTIES.includes(parsed.difficulty as NextDifficulty) &&
      typeof parsed.rationale === 'string'
    ) {
      return {
        difficulty: parsed.difficulty as NextDifficulty,
        rationale: parsed.rationale,
        accuracyPercent: accuracy,
        source: 'ai',
        promptVersion: p.version,
      };
    }

    return {
      difficulty: heuristic.difficulty,
      rationale: heuristic.rationale,
      accuracyPercent: accuracy,
      source: 'fallback',
    };
  }

  // 4 -----------------------------------------------------------------------
  /**
   * Evalúa un intento de ejercicio guided_code con Gemini como juez tolerante.
   * Independiente de POST /progress/attempts: Flutter llama aquí y luego pasa
   * el `correct` resultante a ProgressModule.
   */
  async evaluateGuidedCode(
    userId: string,
    exerciseId: string,
    code: string,
  ): Promise<CodeEvaluation> {
    const exercise = await this.coursesService.getExercise(exerciseId);
    if (exercise.type !== ExerciseType.GUIDED_CODE) {
      throw new BadRequestException(
        'Este endpoint solo evalúa ejercicios de tipo guided_code.',
      );
    }

    const p = SYSTEM_PROMPTS.evaluateGuidedCode;
    const submitted = code.trim();
    const cacheKey = `evaluate:${exerciseId}:${sha1(normalizeCode(submitted))}`;

    const raw = await this.callWithCache(userId, cacheKey, () =>
      this.gemini.generate({
        system: p.text,
        user: JSON.stringify({
          enunciado: exercise.prompt,
          solucionReferencia: exercise.solutionCode ?? null,
          salidaEsperada: exercise.expectedOutput ?? null,
          codigoDelEstudiante: submitted,
        }),
        json: true,
        temperature: 0.1,
      }),
    );

    const parsed = raw
      ? this.parseJson<{ correct?: unknown; feedback?: unknown }>(raw)
      : null;
    if (
      parsed &&
      typeof parsed.correct === 'boolean' &&
      typeof parsed.feedback === 'string'
    ) {
      return {
        correct: parsed.correct,
        feedback: parsed.feedback,
        source: 'ai',
        promptVersion: p.version,
      };
    }

    return this.fallbackEvaluation(exercise, submitted);
  }

  // -----------------------------------------------------------------------

  /**
   * Ejecuta `fn` (una llamada a Gemini) respetando caché y rate limit.
   * Devuelve el texto, o `null` si la IA está desactivada, limitada o falló
   * — el caller decide el fallback. Nunca lanza por fallo de la IA.
   */
  private async callWithCache(
    userId: string,
    cacheKey: string,
    fn: () => Promise<string>,
    ttlMs?: number,
  ): Promise<string | null> {
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) return cached;

    if (!this.gemini.enabled) return null;
    if (!this.limiter.tryConsume(userId)) {
      this.logger.warn(`Rate limit de IA alcanzado para el usuario ${userId}`);
      return null;
    }

    try {
      const text = await fn();
      this.cache.set(cacheKey, text, ttlMs);
      return text;
    } catch (err) {
      this.logger.warn(
        `Llamada a Gemini falló (${cacheKey}): ${(err as Error).message}`,
      );
      return null;
    }
  }

  private difficultyHeuristic(accuracy: number | null): {
    difficulty: NextDifficulty;
    rationale: string;
  } {
    if (accuracy === null) {
      return {
        difficulty: 'same',
        rationale:
          'Aún no hay suficientes intentos para ajustar la dificultad.',
      };
    }
    if (accuracy < 50) {
      return {
        difficulty: 'easier',
        rationale: `Aciertos recientes en ${accuracy}%: conviene reforzar con algo más sencillo.`,
      };
    }
    if (accuracy >= 85) {
      return {
        difficulty: 'harder',
        rationale: `Aciertos recientes en ${accuracy}%: puede con un reto mayor.`,
      };
    }
    return {
      difficulty: 'same',
      rationale: `Aciertos recientes en ${accuracy}%: mantener el nivel actual.`,
    };
  }

  private fallbackEvaluation(
    exercise: { solutionCode?: unknown; feedback?: unknown },
    submitted: string,
  ): CodeEvaluation {
    const reference =
      typeof exercise.solutionCode === 'string' ? exercise.solutionCode : '';
    const matches =
      reference.length > 0 &&
      normalizeCode(submitted) === normalizeCode(reference);

    if (matches) {
      return {
        correct: true,
        feedback:
          (typeof exercise.feedback === 'string' && exercise.feedback) ||
          '¡Correcto! Tu código coincide con la solución esperada.',
        source: 'fallback',
      };
    }
    return {
      correct: false,
      feedback:
        'No pudimos evaluar con IA en este momento. Compara tu código línea por línea con el ejemplo del ejercicio y vuelve a intentarlo.',
      source: 'fallback',
    };
  }

  private parseJson<T>(raw: string): T | null {
    const cleaned = raw
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/, '')
      .trim();
    try {
      return JSON.parse(cleaned) as T;
    } catch {
      return null;
    }
  }
}

/** Normaliza código Python para comparaciones tolerantes en el fallback. */
export function normalizeCode(code: string): string {
  return code
    .split('\n')
    .map((line) => line.replace(/#.*$/, '').trimEnd())
    .filter((line) => line.trim().length > 0)
    .join('\n')
    .replace(/'/g, '"')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function sha1(input: string): string {
  return createHash('sha1').update(input).digest('hex');
}
