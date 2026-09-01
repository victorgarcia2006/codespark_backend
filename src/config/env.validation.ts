import * as Joi from 'joi';

/**
 * Esquema de variables de entorno.
 *
 * `@nestjs/config` valida `process.env` contra este esquema al arrancar la
 * aplicación. Si `MONGO_URL` o `JWT_SECRET` no están definidas, el arranque
 * falla de inmediato con un mensaje explícito en vez de fallar más tarde de
 * forma confusa (tokens firmados con `undefined`, reintentos infinitos de
 * conexión a Mongo, etc.).
 *
 * Las variables se exportan en el shell, no en un archivo `.env`
 * (ver CLAUDE.md). `.env.example` solo documenta los nombres esperados.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  PORT: Joi.number().port().default(3000),

  // Cadena de conexión estándar de MongoDB Atlas (mongodb+srv://... o
  // mongodb://...). Sin opciones adicionales: el workaround de family:4 /
  // URI directa de replica set quedó descartado.
  MONGO_URL: Joi.string()
    .uri({ scheme: ['mongodb', 'mongodb+srv'] })
    .required(),

  // Secreto para firmar/verificar los JWT. Generar con:
  //   openssl rand -base64 32
  JWT_SECRET: Joi.string().min(16).required(),

  JWT_EXPIRES_IN: Joi.string().default('7d'),

  // Motor adaptativo (AiModule). OPCIONAL: si falta, el AiModule degrada en
  // silencio al contenido genérico del ejercicio y nunca rompe el flujo.
  // Obtener en https://aistudio.google.com/ · nunca commitear el valor.
  GEMINI_API_KEY: Joi.string().optional(),
  // gemini-2.5-flash y gemini-2.0-flash devuelven 404 para API keys nuevas;
  // gemini-3.6-flash es el modelo vigente del free tier.
  GEMINI_MODEL: Joi.string().default('gemini-3.6-flash'),
});
