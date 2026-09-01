import { ConfigService } from '@nestjs/config';
import { GeminiClient } from './gemini.client';

/** GeminiClient con el SDK sustituido por un `generateContent` mockeado. */
function makeClient(response: unknown) {
  const config = {
    get: (key: string) => (key === 'GEMINI_API_KEY' ? 'test-key' : undefined),
  } as unknown as ConfigService;
  const client = new GeminiClient(config);
  const generateContent = jest.fn().mockResolvedValue(response);
  (client as unknown as { ai: unknown }).ai = { models: { generateContent } };
  return { client, generateContent };
}

describe('GeminiClient.generate', () => {
  it('devuelve el texto (trim) cuando finishReason=STOP', async () => {
    const { client } = makeClient({
      candidates: [{ finishReason: 'STOP' }],
      usageMetadata: { thoughtsTokenCount: 300, candidatesTokenCount: 40 },
      text: '  Enunciado adaptado.  ',
    });

    await expect(client.generate({ system: 's', user: 'u' })).resolves.toBe(
      'Enunciado adaptado.',
    );
  });

  it('lanza gemini-finish-reason cuando la respuesta se truncó (MAX_TOKENS)', async () => {
    const { client } = makeClient({
      candidates: [{ finishReason: 'MAX_TOKENS' }],
      // texto presente pero cortado a medias: no debe devolverse como válido
      text: 'Crea un encabezado para un informe de recursos hum',
    });

    await expect(client.generate({ system: 's', user: 'u' })).rejects.toThrow(
      'gemini-finish-reason:MAX_TOKENS',
    );
  });

  it('lanza gemini-finish-reason cuando el modelo bloquea por SAFETY', async () => {
    const { client } = makeClient({
      candidates: [{ finishReason: 'SAFETY' }],
      text: '',
    });

    await expect(client.generate({ system: 's', user: 'u' })).rejects.toThrow(
      'gemini-finish-reason:SAFETY',
    );
  });

  it('respeta maxOutputTokens y no manda thinkingConfig si no se pide', async () => {
    const { client, generateContent } = makeClient({
      candidates: [{ finishReason: 'STOP' }],
      text: 'ok',
    });

    await client.generate({ system: 's', user: 'u', maxOutputTokens: 2048 });

    const cfg = generateContent.mock.calls[0][0].config;
    expect(cfg.maxOutputTokens).toBe(2048);
    expect(cfg.thinkingConfig).toBeUndefined();
  });
});
