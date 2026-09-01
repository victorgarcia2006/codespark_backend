import { BadRequestException } from '@nestjs/common';
import { RateLimiter, TtlCache } from './ai-cache.util';
import { AiService, personalizeCacheKey } from './ai.service';
import { GeminiClient } from './gemini.client';
import { CoursesService } from '../courses/courses.service';
import { ProgressService } from '../progress/progress.service';
import { SYSTEM_PROMPTS } from './prompts/system-prompts';

type FakeGemini = { enabled: boolean; generate: jest.Mock };

const guidedExercise = {
  id: 'ex1',
  type: 'guided_code',
  prompt: 'Muestra el presupuesto restante del proyecto.',
  solutionCode: 'print("Hola, soy programador")',
  expectedOutput: 'Hola, soy programador',
  feedback: 'Cada print() muestra una línea.',
};

// Backoff ~instantáneo para no alargar los tests de reintento.
const fastRetry = { retry: { backoffMs: [1, 1] } };

/** Error tipo `@google/genai` ApiError con un status HTTP. */
function apiError(status: number, message: string): Error {
  return Object.assign(new Error(message), { status });
}

function makeService(
  gemini: FakeGemini,
  exercise: unknown = guidedExercise,
  stats: unknown = { attempts: { total: 0, correct: 0 } },
  overrides = {},
) {
  const courses = {
    getExercise: jest.fn().mockResolvedValue(exercise),
  } as unknown as CoursesService;
  const progress = {
    getStats: jest.fn().mockResolvedValue(stats),
  } as unknown as ProgressService;
  const service = new AiService(
    gemini as unknown as GeminiClient,
    courses,
    progress,
    overrides,
  );
  return { service, courses, progress };
}

describe('AiService', () => {
  describe('personalizeStatement', () => {
    it('usa Gemini cuando está disponible', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest
          .fn()
          .mockResolvedValue(
            'Calcula el presupuesto de una campaña de enfermería.',
          ),
      };
      const { service } = makeService(gemini);

      const res = await service.personalizeStatement('u1', 'ex1', 'Enfermería');

      expect(res).toEqual({
        prompt: 'Calcula el presupuesto de una campaña de enfermería.',
        personalized: true,
        source: 'ai',
        promptVersion: SYSTEM_PROMPTS.personalizeStatement.version,
      });
      expect(gemini.generate).toHaveBeenCalledTimes(1);
      expect(gemini.generate.mock.calls[0][0].system).toBe(
        SYSTEM_PROMPTS.personalizeStatement.text,
      );
    });

    it('sin profesión: devuelve el enunciado genérico sin llamar a la IA', async () => {
      const gemini: FakeGemini = { enabled: true, generate: jest.fn() };
      const { service } = makeService(gemini);

      const res = await service.personalizeStatement('u1', 'ex1', '   ');

      expect(res).toMatchObject({
        prompt: guidedExercise.prompt,
        personalized: false,
        source: 'fallback',
      });
      expect(gemini.generate).not.toHaveBeenCalled();
    });

    it('IA deshabilitada: fallback silencioso al genérico', async () => {
      const gemini: FakeGemini = { enabled: false, generate: jest.fn() };
      const { service } = makeService(gemini);

      const res = await service.personalizeStatement('u1', 'ex1', 'Derecho');

      expect(res).toMatchObject({ personalized: false, source: 'fallback' });
      expect(gemini.generate).not.toHaveBeenCalled();
    });

    it('IA lanza un error no transitorio: fallback silencioso, no propaga', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest.fn().mockRejectedValue(new Error('boom')),
      };
      const { service } = makeService(gemini);

      const res = await service.personalizeStatement('u1', 'ex1', 'Derecho');
      expect(res).toMatchObject({
        prompt: guidedExercise.prompt,
        personalized: false,
        source: 'fallback',
      });
      expect(gemini.generate).toHaveBeenCalledTimes(1);
    });

    it('cachea por ejercicio + profesión', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest.fn().mockResolvedValue('adaptado'),
      };
      const { service } = makeService(gemini);

      await service.personalizeStatement('u1', 'ex1', 'Contabilidad');
      await service.personalizeStatement('u2', 'ex1', 'contabilidad');

      expect(gemini.generate).toHaveBeenCalledTimes(1);
    });
  });

  describe('reintentos (solo errores transitorios)', () => {
    it('reintenta en 503 UNAVAILABLE y usa la respuesta del reintento', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest
          .fn()
          .mockRejectedValueOnce(
            apiError(503, 'The model is overloaded. UNAVAILABLE'),
          )
          .mockResolvedValueOnce('adaptado'),
      };
      const { service } = makeService(
        gemini,
        guidedExercise,
        undefined,
        fastRetry,
      );

      const res = await service.personalizeStatement('u1', 'ex1', 'Enfermería');

      expect(res).toMatchObject({ prompt: 'adaptado', personalized: true });
      expect(gemini.generate).toHaveBeenCalledTimes(2);
    });

    it('NO reintenta en error no transitorio (401 key inválida): fallback inmediato', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest
          .fn()
          .mockRejectedValue(apiError(401, 'API key not valid')),
      };
      const { service } = makeService(
        gemini,
        guidedExercise,
        undefined,
        fastRetry,
      );

      const res = await service.personalizeStatement('u1', 'ex1', 'Enfermería');

      expect(res).toMatchObject({ personalized: false, source: 'fallback' });
      expect(gemini.generate).toHaveBeenCalledTimes(1);
    });

    it('503 persistente: agota los reintentos (3 intentos) y cae al fallback', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest
          .fn()
          .mockRejectedValue(apiError(503, 'still overloaded')),
      };
      const { service } = makeService(
        gemini,
        guidedExercise,
        undefined,
        fastRetry,
      );

      const res = await service.personalizeStatement('u1', 'ex1', 'Enfermería');

      expect(res).toMatchObject({ personalized: false, source: 'fallback' });
      expect(gemini.generate).toHaveBeenCalledTimes(3);
    });

    it('respuesta truncada (finishReason MAX_TOKENS): fallback sin reintento', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest
          .fn()
          .mockRejectedValue(new Error('gemini-finish-reason:MAX_TOKENS')),
      };
      const { service } = makeService(
        gemini,
        guidedExercise,
        undefined,
        fastRetry,
      );

      const res = await service.personalizeStatement(
        'u1',
        'ex1',
        'Recursos Humanos',
      );

      expect(res).toMatchObject({ personalized: false, source: 'fallback' });
      expect(gemini.generate).toHaveBeenCalledTimes(1);
    });

    it('reintenta también en timeout de red (AbortError)', async () => {
      const abort = Object.assign(new Error('The operation was aborted'), {
        name: 'AbortError',
      });
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest
          .fn()
          .mockRejectedValueOnce(abort)
          .mockResolvedValueOnce('adaptado'),
      };
      const { service } = makeService(
        gemini,
        guidedExercise,
        undefined,
        fastRetry,
      );

      const res = await service.personalizeStatement('u1', 'ex1', 'Enfermería');

      expect(res).toMatchObject({ prompt: 'adaptado' });
      expect(gemini.generate).toHaveBeenCalledTimes(2);
    });
  });

  describe('progressiveHint', () => {
    it('devuelve la pista de Gemini', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest
          .fn()
          .mockResolvedValue('Fíjate en qué función imprime en pantalla.'),
      };
      const { service } = makeService(gemini);

      const res = await service.progressiveHint('u1', 'ex1', 2);
      expect(res).toEqual({
        hint: 'Fíjate en qué función imprime en pantalla.',
        level: 2,
        source: 'ai',
        promptVersion: SYSTEM_PROMPTS.progressiveHint.version,
      });
    });

    it('fallback: usa el feedback del ejercicio', async () => {
      const gemini: FakeGemini = { enabled: false, generate: jest.fn() };
      const { service } = makeService(gemini);

      const res = await service.progressiveHint('u1', 'ex1', 1);
      expect(res).toEqual({
        hint: guidedExercise.feedback,
        level: 1,
        source: 'fallback',
      });
    });
  });

  describe('suggestNextDifficulty', () => {
    it('con accuracy override y JSON válido usa la sugerencia de Gemini', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest
          .fn()
          .mockResolvedValue(
            '{"difficulty":"harder","rationale":"Vas muy bien."}',
          ),
      };
      const { service } = makeService(gemini);

      const res = await service.suggestNextDifficulty('u1', 92);
      expect(res).toMatchObject({
        difficulty: 'harder',
        rationale: 'Vas muy bien.',
        accuracyPercent: 92,
        source: 'ai',
      });
    });

    it('IA deshabilitada: heurística por % de aciertos de ProgressModule', async () => {
      const gemini: FakeGemini = { enabled: false, generate: jest.fn() };
      const { service } = makeService(gemini, guidedExercise, {
        attempts: { total: 10, correct: 3 },
      });

      const res = await service.suggestNextDifficulty('u1');
      expect(res).toMatchObject({
        difficulty: 'easier',
        accuracyPercent: 30,
        source: 'fallback',
      });
    });

    it('JSON inválido de Gemini => cae a la heurística', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest.fn().mockResolvedValue('no soy json'),
      };
      const { service } = makeService(gemini, guidedExercise, {
        attempts: { total: 8, correct: 7 },
      });

      const res = await service.suggestNextDifficulty('u1');
      expect(res).toMatchObject({ difficulty: 'harder', source: 'fallback' });
    });

    it('sin intentos: dificultad "same" y accuracyPercent null', async () => {
      const gemini: FakeGemini = { enabled: false, generate: jest.fn() };
      const { service } = makeService(gemini);

      const res = await service.suggestNextDifficulty('u1');
      expect(res).toMatchObject({
        difficulty: 'same',
        accuracyPercent: null,
        source: 'fallback',
      });
    });
  });

  describe('evaluateGuidedCode', () => {
    it('IA: devuelve el veredicto del juez', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest
          .fn()
          .mockResolvedValue(
            '{"correct":true,"feedback":"Bien hecho, salida correcta."}',
          ),
      };
      const { service } = makeService(gemini);

      const res = await service.evaluateGuidedCode(
        'u1',
        'ex1',
        "print('otra cosa')",
      );
      expect(res).toEqual({
        correct: true,
        feedback: 'Bien hecho, salida correcta.',
        source: 'ai',
        promptVersion: SYSTEM_PROMPTS.evaluateGuidedCode.version,
      });
    });

    it('rechaza ejercicios que no son guided_code', async () => {
      const gemini: FakeGemini = { enabled: true, generate: jest.fn() };
      const { service } = makeService(gemini, {
        ...guidedExercise,
        type: 'multiple_choice',
      });

      await expect(
        service.evaluateGuidedCode('u1', 'ex1', 'x'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('fallback: acepta el mismo código con comillas simples y espacios', async () => {
      const gemini: FakeGemini = { enabled: false, generate: jest.fn() };
      const { service } = makeService(gemini);

      const res = await service.evaluateGuidedCode(
        'u1',
        'ex1',
        "  print('Hola, soy programador')  ",
      );
      expect(res).toMatchObject({ correct: true, source: 'fallback' });
    });

    it('fallback: rechaza código distinto sin arriesgar un falso positivo', async () => {
      const gemini: FakeGemini = { enabled: false, generate: jest.fn() };
      const { service } = makeService(gemini);

      const res = await service.evaluateGuidedCode(
        'u1',
        'ex1',
        'print("otra")',
      );
      expect(res).toMatchObject({ correct: false, source: 'fallback' });
    });

    it('cachea por hash del código enviado', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest
          .fn()
          .mockResolvedValue('{"correct":false,"feedback":"Casi."}'),
      };
      const { service } = makeService(gemini);

      await service.evaluateGuidedCode('u1', 'ex1', 'print(x)');
      await service.evaluateGuidedCode('u2', 'ex1', 'print(x)');
      expect(gemini.generate).toHaveBeenCalledTimes(1);
    });

    describe('con enunciado personalizado en caché', () => {
      // Código válido para la versión personalizada: misma estructura que la
      // solución genérica (un print de un texto), pero mensaje distinto — no
      // coincide literalmente con `print("Hola, soy programador")`.
      const personalizedAnswer = 'print("Registro de cuidados del paciente")';

      it('fallback: evalúa contra la estructura personalizada => correcto', async () => {
        const cache = new TtlCache<string>();
        cache.set(
          personalizeCacheKey('ex1', 'Enfermería'),
          'En enfermería, registra el nombre del paciente en pantalla.',
        );
        const gemini: FakeGemini = { enabled: false, generate: jest.fn() };
        const { service } = makeService(gemini, guidedExercise, undefined, {
          cache,
        });

        const res = await service.evaluateGuidedCode(
          'u1',
          'ex1',
          personalizedAnswer,
          'Enfermería',
        );

        expect(res).toMatchObject({ correct: true, source: 'fallback' });
      });

      it('sin personalización en caché: el mismo código se rechaza (compara con la genérica)', async () => {
        const gemini: FakeGemini = { enabled: false, generate: jest.fn() };
        const { service } = makeService(gemini);

        const res = await service.evaluateGuidedCode(
          'u1',
          'ex1',
          personalizedAnswer,
          'Enfermería',
        );

        expect(res).toMatchObject({ correct: false, source: 'fallback' });
      });

      it('IA: incluye el enunciado personalizado en el prompt del juez', async () => {
        const cache = new TtlCache<string>();
        const personalized =
          'En enfermería, registra el nombre del paciente en pantalla.';
        cache.set(personalizeCacheKey('ex1', 'Enfermería'), personalized);
        const gemini: FakeGemini = {
          enabled: true,
          generate: jest
            .fn()
            .mockResolvedValue('{"correct":true,"feedback":"Bien."}'),
        };
        const { service } = makeService(gemini, guidedExercise, undefined, {
          cache,
        });

        const res = await service.evaluateGuidedCode(
          'u1',
          'ex1',
          personalizedAnswer,
          'Enfermería',
        );

        expect(res).toMatchObject({ correct: true, source: 'ai' });
        const userPayload = gemini.generate.mock.calls[0][0].user as string;
        expect(userPayload).toContain('enunciadoPersonalizado');
        expect(userPayload).toContain(personalized);
      });
    });
  });

  describe('rate limiting', () => {
    it('al superar el límite por usuario, cae al fallback sin llamar a Gemini', async () => {
      const gemini: FakeGemini = {
        enabled: true,
        generate: jest.fn().mockResolvedValue('adaptado'),
      };
      const { service } = makeService(gemini, guidedExercise, undefined, {
        limiter: new RateLimiter(1, 60_000),
        cache: new TtlCache<string>(60_000),
      });

      const a = await service.personalizeStatement('u1', 'exA', 'Arte');
      const b = await service.personalizeStatement('u1', 'exB', 'Arte');

      expect(a.source).toBe('ai');
      expect(b.source).toBe('fallback');
      expect(gemini.generate).toHaveBeenCalledTimes(1);
    });
  });
});
