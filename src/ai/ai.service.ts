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

/**
 * Reintentos SOLO para errores transitorios de Gemini (503 UNAVAILABLE,
 * timeouts, cortes de red). El total está acotado por `totalBudgetMs` para que
 * la UI no se sienta colgada — queda por debajo del `receiveTimeout` de 15s del
 * cliente móvil.
 */
export interface RetryConfig {
  /** Intentos totales (incluye el primero). */
  maxAttempts?: number;
  /** Espera antes del reintento N (índice 0 = antes del 2º intento). */
  backoffMs?: number[];
  perAttemptTimeoutMs?: number;
  totalBudgetMs?: number;
}

const DEFAULT_RETRY: Required<RetryConfig> = {
  maxAttempts: 3,
  // El "thinking" siempre activo de gemini-3.6-flash hace que una llamada
  // legítima tarde 8-12s; con 8s se caía siempre al fallback. 12s por intento
  // deja terminar esas llamadas y aún permite reintentar un 503 (que falla
  // rápido). El total queda bajo el receiveTimeout de 15s del cliente móvil.
  backoffMs: [500, 1000],
  perAttemptTimeoutMs: 12000,
  totalBudgetMs: 14000,
};

/**
 * Presupuesto de salida holgado para los textos cortos de la IA
 * (`personalizeStatement`, `progressiveHint`).
 *
 * `gemini-3.6-flash` tiene "thinking" siempre activo y consume del MISMO límite
 * que la salida visible. Con el default de 1024 el razonamiento (~300-600
 * tokens medidos) dejaba muy poco margen y la respuesta se cortaba
 * (finishReason=MAX_TOKENS). No se puede desactivar el thinking en este modelo
 * (`thinkingBudget: 0` → 400 INVALID_ARGUMENT), así que se sube el límite total
 * con margen — el texto visible sigue siendo corto, solo se paga lo generado.
 */
const SHORT_TEXT_MAX_OUTPUT_TOKENS = 2048;

export interface AiServiceOverrides {
  cache?: TtlCache<string>;
  limiter?: RateLimiter;
  retry?: RetryConfig;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly cache: TtlCache<string>;
  private readonly limiter: RateLimiter;
  private readonly retry: Required<RetryConfig>;

  constructor(
    private readonly gemini: GeminiClient,
    private readonly coursesService: CoursesService,
    private readonly progressService: ProgressService,
    @Optional() overrides: AiServiceOverrides = {},
  ) {
    this.cache = overrides.cache ?? new TtlCache<string>();
    this.limiter = overrides.limiter ?? new RateLimiter();
    this.retry = { ...DEFAULT_RETRY, ...(overrides.retry ?? {}) };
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

    const text = await this.callWithCache(
      userId,
      personalizeCacheKey(exerciseId, prof),
      ({ timeoutMs }) =>
        this.gemini.generate({
          system: p.text,
          user: JSON.stringify({ enunciadoGenerico: generic, profesion: prof }),
          temperature: 0.6,
          timeoutMs,
          maxOutputTokens: SHORT_TEXT_MAX_OUTPUT_TOKENS,
          label: 'personalize',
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
    const text = await this.callWithCache(userId, cacheKey, ({ timeoutMs }) =>
      this.gemini.generate({
        system: p.text,
        user: JSON.stringify({
          enunciado: exercise.prompt,
          solucionReferencia: exercise.solutionCode ?? null,
          salidaEsperada: exercise.expectedOutput ?? null,
          nivelPista: level,
        }),
        temperature: 0.5,
        timeoutMs,
        maxOutputTokens: SHORT_TEXT_MAX_OUTPUT_TOKENS,
        label: 'hint',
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
      ({ timeoutMs }) =>
        this.gemini.generate({
          system: p.text,
          user: JSON.stringify({
            porcentajeAciertos: accuracy,
            intentos: attempts,
          }),
          json: true,
          temperature: 0.2,
          timeoutMs,
          label: 'difficulty',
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
   *
   * Si el usuario vio una versión PERSONALIZADA del enunciado (cacheada por
   * `personalizeStatement`), la evaluación se hace contra esa versión: su
   * código correcto para el contexto adaptado no debe rechazarse por no
   * coincidir con el ejercicio genérico. No se fuerza una personalización
   * nueva aquí — solo se reutiliza la que ya esté en caché.
   */
  async evaluateGuidedCode(
    userId: string,
    exerciseId: string,
    code: string,
    profession?: string,
  ): Promise<CodeEvaluation> {
    const exercise = await this.coursesService.getExercise(exerciseId);
    if (exercise.type !== ExerciseType.GUIDED_CODE) {
      throw new BadRequestException(
        'Este endpoint solo evalúa ejercicios de tipo guided_code.',
      );
    }

    const prof = (profession ?? '').trim();
    const personalizedStatement = prof
      ? this.cache.get(personalizeCacheKey(exerciseId, prof))
      : undefined;

    const p = SYSTEM_PROMPTS.evaluateGuidedCode;
    const submitted = code.trim();
    const cacheKey = `evaluate:${exerciseId}:${personalizedStatement ? 'p' : 'g'}:${sha1(
      normalizeCode(submitted),
    )}`;

    const raw = await this.callWithCache(userId, cacheKey, ({ timeoutMs }) =>
      this.gemini.generate({
        system: p.text,
        user: JSON.stringify({
          enunciado: exercise.prompt,
          enunciadoPersonalizado: personalizedStatement ?? undefined,
          solucionReferencia: exercise.solutionCode ?? null,
          salidaEsperada: exercise.expectedOutput ?? null,
          codigoDelEstudiante: submitted,
        }),
        json: true,
        temperature: 0.1,
        timeoutMs,
        label: 'evaluate',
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

    return this.fallbackEvaluation(
      exercise,
      submitted,
      personalizedStatement !== undefined,
    );
  }

  // -----------------------------------------------------------------------

  /**
   * Ejecuta `fn` (una llamada a Gemini) respetando caché, rate limit y
   * reintentos con backoff para errores transitorios. Devuelve el texto, o
   * `null` si la IA está desactivada, limitada o falló definitivamente — el
   * caller decide el fallback. Nunca lanza por fallo de la IA.
   */
  private async callWithCache(
    userId: string,
    cacheKey: string,
    fn: (opts: { timeoutMs: number }) => Promise<string>,
    ttlMs?: number,
  ): Promise<string | null> {
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) return cached;

    if (!this.gemini.enabled) return null;
    if (!this.limiter.tryConsume(userId)) {
      this.logger.warn(`Rate limit de IA alcanzado para el usuario ${userId}`);
      return null;
    }

    const r = this.retry;
    const start = Date.now();
    let lastError: unknown;

    for (let attempt = 1; attempt <= r.maxAttempts; attempt++) {
      const remaining = r.totalBudgetMs - (Date.now() - start);
      if (remaining <= 500) break;
      const timeoutMs = Math.max(
        500,
        Math.min(r.perAttemptTimeoutMs, remaining),
      );

      try {
        const text = await fn({ timeoutMs });
        this.cache.set(cacheKey, text, ttlMs);
        return text;
      } catch (err) {
        lastError = err;
        const backoff = r.backoffMs[attempt - 1] ?? r.backoffMs.at(-1) ?? 500;
        const canRetry =
          attempt < r.maxAttempts &&
          isTransientAiError(err) &&
          Date.now() - start + backoff < r.totalBudgetMs;

        if (!canRetry) break;

        this.logger.warn(
          `Gemini transitorio (${cacheKey}); reintento ${attempt}/${r.maxAttempts - 1}: ${(err as Error).message}`,
        );
        await delay(backoff);
      }
    }

    this.logger.warn(
      `Llamada a Gemini falló (${cacheKey}): ${(lastError as Error)?.message}`,
    );
    return null;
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
    isPersonalized: boolean,
  ): CodeEvaluation {
    const reference =
      typeof exercise.solutionCode === 'string' ? exercise.solutionCode : '';

    // Sin personalización: comparación exacta normalizada contra la solución
    // canónica. Con personalización: no hay solución canónica para el contexto
    // adaptado, así que se compara la ESTRUCTURA (mismo esqueleto de código,
    // aunque cambien nombres de variables, valores y mensajes).
    const matches =
      reference.length > 0 &&
      (isPersonalized
        ? structuralSkeleton(reference).length > 0 &&
          structuralSkeleton(submitted) === structuralSkeleton(reference)
        : normalizeCode(submitted) === normalizeCode(reference));

    if (matches) {
      return {
        correct: true,
        feedback: isPersonalized
          ? 'Sin IA ahora, pero tu código tiene la estructura correcta para la versión adaptada. ¡Bien!'
          : (typeof exercise.feedback === 'string' && exercise.feedback) ||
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

/** Clave de caché de la personalización — misma forma que `personalizeStatement`. */
export function personalizeCacheKey(
  exerciseId: string,
  profession: string,
): string {
  return `personalize:${exerciseId}:${profession.trim().toLowerCase()}`;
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

const PY_KEEP =
  'if|elif|else|for|while|def|return|print|input|int|float|str|len|range|and|or|not|in|is|True|False|None|import|from|as|class|try|except|finally|pass|break|continue|with|lambda';

/**
 * "Esqueleto" estructural del código: quita literales de texto/números y
 * reemplaza los identificadores por `id`, dejando solo la forma (keywords,
 * llamadas, operadores). Sirve para comparar un intento contra la solución
 * genérica cuando el enunciado fue personalizado (mismo concepto, distinto
 * ropaje) y no hay IA disponible.
 */
export function structuralSkeleton(code: string): string {
  return normalizeCode(code)
    .replace(/"[^"]*"/g, '""')
    .replace(/\b\d+(?:\.\d+)?\b/g, '0')
    .replace(new RegExp(`\\b(?!(?:${PY_KEEP})\\b)[A-Za-z_]\\w*\\b`, 'g'), 'id')
    .trim();
}

/**
 * ¿El error de Gemini es transitorio (vale la pena reintentar)?
 * Transitorio: 5xx (incluido 503 UNAVAILABLE), timeouts, cortes de red.
 * NO transitorio: 4xx (400 mal formada, 401/403 key inválida, 429 cuota) y
 * los centinelas internos.
 */
export function isTransientAiError(err: unknown): boolean {
  if (!err) return false;
  const e = err as {
    status?: unknown;
    code?: unknown;
    name?: unknown;
    message?: unknown;
  };
  const msg = String(e.message ?? err);

  // Centinelas internos: nunca reintentar. Una respuesta truncada
  // (gemini-finish-reason:MAX_TOKENS) o bloqueada volvería a truncarse igual.
  if (/gemini-(disabled|empty-response|finish-reason)/i.test(msg)) return false;

  const status =
    typeof e.status === 'number'
      ? e.status
      : typeof e.code === 'number'
        ? e.code
        : undefined;
  if (status !== undefined) return status >= 500 && status <= 599;

  if (e.name === 'AbortError' || e.name === 'TimeoutError') return true;

  return /\b50\d\b|UNAVAILABLE|overloaded|high demand|temporarily unavailable|fetch failed|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ENOTFOUND|socket hang up|network\s?error|timed?\s?out/i.test(
    msg,
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sha1(input: string): string {
  return createHash('sha1').update(input).digest('hex');
}
