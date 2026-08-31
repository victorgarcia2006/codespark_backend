# CodeSpark — Contexto del Proyecto

## Qué es
App móvil educativa estilo Duolingo para enseñar Python a profesionales y
estudiantes de áreas NO técnicas (IPN). Currículum de 4 niveles, 100% práctico,
gamificado (XP, badges, rachas, vidas), con personalización por IA según la
profesión declarada del usuario.

## Stack
- Backend: NestJS + MongoDB Atlas vía Mongoose
- Frontend: FlutterFlow (fuera del alcance de Claude Code salvo que el proyecto
  esté exportado como código Flutter nativo dentro de este repo — confirmar)
- IA adaptativa: Gemini Flash (Google AI Studio), paquete `@google/genai`
- Versionado: Conventional Commits (feat:, fix:, docs:, refactor:, chore:, test:)
- Gestión de tareas: ClickUp, con documentación inline por tarea

## Ya implementado — no reescribir sin revisar primero
- `AuthModule`: registro, login, `JwtAuthGuard` global vía `APP_GUARD`,
  decorador `@Public()` para marcar rutas abiertas, decorador `@CurrentUser()`
  para inyectar el usuario autenticado en el request.
- Mensajes de error genéricos en login (previene enumeración de usuarios).
- Conexión a MongoDB Atlas: se usa URI directa de replica set (NO
  `mongodb+srv://`) más la opción `family: 4` dentro de las opciones de
  `MongooseModule.forRoot()` — nunca en el string de conexión. Esto resuelve
  fallos de resolución SRV en redes específicas.
- `MONGO_URL` usa `appName` como query param; el nombre de la DB se parsea de
  `appName` con fallback al subdominio del host.
- Nota: `family: 4` es específico de Mongoose/Node — si algún script usa
  pymongo, ese parámetro no aplica ahí y debe quitarse.

## Reglas de trabajo
- Antes de escribir código nuevo, explora `src/` y replica los patrones ya
  usados en `AuthModule` (estructura de carpetas, guards, decorators, DTOs).
- Prioriza snippets y pasos concretos sobre reescribir archivos completos
  cuando el cambio es acotado.
- Variables de entorno se definen en el shell, no en archivos `.env`.
- Cada tarea de más de 30 minutos se documenta con la plantilla de ClickUp
  (campos obligatorios primero, opcionales después — mínima fricción).
- Un commit por unidad lógica de cambio, formato Conventional Commits.

## Currículum (resumen — detalle completo de ejercicios en el PDF de diseño de niveles)
| Nivel | Nombre | Enfoque | XP total | Badge |
|---|---|---|---|---|
| 1 | De Cero a Código | Input/Output + Variables | 500 | Primera Línea |
| 2 | Tomando Decisiones | if/elif/else | 800 | Pensador Lógico |
| 3 | Automatizando Tareas | Ciclos for + Listas | 1200 | Automatizador |
| 4 | Programador Profesional | Proyectos completos | 2000 | Programador Profesional |

Cada nivel tiene 3-4 módulos; cada módulo tiene 2-3 ejercicios con: enunciado,
código de demostración, ejercicio interactivo, retroalimentación, XP otorgado.