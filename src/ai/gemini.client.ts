import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

export interface GenerateOptions {
  system: string;
  user: string;
  /** Pide salida JSON (responseMimeType: application/json). */
  json?: boolean;
  temperature?: number;
  timeoutMs?: number;
  maxOutputTokens?: number;
}

// Debe coincidir con el default de GEMINI_MODEL en env.validation.ts.
const DEFAULT_MODEL = 'gemini-3.6-flash';
const DEFAULT_TIMEOUT_MS = 8000;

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

    const res = await this.ai.models.generateContent({
      model: this.model,
      contents: opts.user,
      config: {
        systemInstruction: opts.system,
        temperature: opts.temperature ?? 0.5,
        maxOutputTokens: opts.maxOutputTokens ?? 800,
        abortSignal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT_MS),
        ...(opts.json ? { responseMimeType: 'application/json' } : {}),
      },
    });

    const text = res.text?.trim();
    if (!text) throw new Error('gemini-empty-response');
    return text;
  }
}
