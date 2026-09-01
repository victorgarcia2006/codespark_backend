import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GenerateContentConfig, GoogleGenAI } from '@google/genai';

export interface GenerateOptions {
  system: string;
  user: string;
  /** Pide salida JSON (responseMimeType: application/json). */
  json?: boolean;
  temperature?: number;
  timeoutMs?: number;
  maxOutputTokens?: number;
  /**
   * Presupuesto de "thinking" (razonamiento interno) en tokens; `0` lo
   * desactiva. OJO: el thinking consume del MISMO límite que la salida visible,
   * así que dejarlo en automático puede truncar respuestas cortas. Para textos
   * breves (personalizar enunciado, pistas) conviene `0`.
   */
  thinkingBudget?: number;
  /** Etiqueta para el log de diagnóstico (`finishReason` y uso de tokens). */
  label?: string;
}

// Debe coincidir con el default de GEMINI_MODEL en env.validation.ts.
const DEFAULT_MODEL = 'gemini-3.6-flash';
const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_MAX_OUTPUT_TOKENS = 1024;

/**
 * Envoltura fina sobre `@google/genai`. Si no hay `GEMINI_API_KEY`, `enabled`
 * es false y `generate` lanza — el AiService lo traduce a fallback silencioso.
 */
@Injectable()
export class GeminiClient {
  private readonly logger = new Logger(GeminiClient.name);
  private readonly ai?: GoogleGenAI;
  readonly model: string;

  constructor(config: ConfigService) {
    const apiKey = config.get<string>('GEMINI_API_KEY');
    this.model = config.get<string>('GEMINI_MODEL') ?? DEFAULT_MODEL;
    if (apiKey) {
      this.ai = new GoogleGenAI({ apiKey });
    } else {
      this.logger.warn(
        'GEMINI_API_KEY ausente — AiModule degradará al contenido genérico.',
      );
    }
  }

  get enabled(): boolean {
    return this.ai !== undefined;
  }

  async generate(opts: GenerateOptions): Promise<string> {
    if (!this.ai) throw new Error('gemini-disabled');

    const maxOutputTokens = opts.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
    const config: GenerateContentConfig = {
      systemInstruction: opts.system,
      temperature: opts.temperature ?? 0.5,
      maxOutputTokens,
      abortSignal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      responseMimeType: opts.json ? 'application/json' : undefined,
      thinkingConfig:
        opts.thinkingBudget !== undefined
          ? { thinkingBudget: opts.thinkingBudget }
          : undefined,
    };

    const res = await this.ai.models.generateContent({
      model: this.model,
      contents: opts.user,
      config,
    });

    const finishReason = res.candidates?.[0]?.finishReason;
    const usage = res.usageMetadata;
    this.logger.debug(
      `${opts.label ?? 'generate'}: finishReason=${finishReason ?? 'n/a'} ` +
        `prompt=${usage?.promptTokenCount ?? '?'} ` +
        `thoughts=${usage?.thoughtsTokenCount ?? 0} ` +
        `output=${usage?.candidatesTokenCount ?? '?'} max=${maxOutputTokens}`,
    );

    // Una respuesta truncada (MAX_TOKENS) o bloqueada (SAFETY, RECITATION...)
    // NO es una respuesta válida: es mejor caer al fallback genérico que
    // mostrar texto cortado a medias como si estuviera completo.
    if (finishReason && finishReason !== 'STOP') {
      throw new Error(`gemini-finish-reason:${finishReason}`);
    }

    const text = res.text?.trim();
    if (!text) throw new Error('gemini-empty-response');
    return text;
  }
}
