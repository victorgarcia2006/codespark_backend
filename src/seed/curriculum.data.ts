import { ExerciseType } from '../courses/schemas/exercise.schema';

/**
 * Currículum completo, transcrito de codespark_curriculum_seed.md (PDF de
 * diseño de niveles). Fuente de verdad para el seed — no resumir ni inventar.
 */

export interface SeedExercise {
  code: string;
  order: number;
  title: string;
  type: ExerciseType;
  prompt: string;
  demoCode?: string;
  starterCode?: string;
  solutionCode?: string;
  expectedOutput?: string;
  feedback?: string;
  requirements?: string[];
  concepts?: string[];
  xp?: number;
  maxXp?: number;
  evaluationCriteria?: { criterion: string; xp: number }[];
}

export interface SeedModule {
  code: string;
  order: number;
  name: string;
  keyConcept?: string;
  exercises: SeedExercise[];
}

export interface SeedLevel {
  code: string;
  order: number;
  name: string;
  focus: string;
  duration?: string;
  totalXp: number;
  badge: string;
  intro?: string;
  modules: SeedModule[];
}

/** Une líneas de código respetando los `\n` literales del texto original. */
const code = (...lines: string[]): string => lines.join('\n');

export const CURRICULUM: SeedLevel[] = [
  {
    code: '1',
    order: 1,
    name: 'De Cero a Código',
    focus: 'Input/Output + Variables + Primeros pasos',
    duration: '2-3 semanas (15 min diarios)',
    totalXp: 500,
    badge: 'Primera Línea',
    intro:
      'Python es como WhatsApp: escribes algo, lo envías, recibes respuestas. En este nivel aprenderás a hacer que Python te "hable" y tú le "respondas". Sin teoría complicada, directo a la práctica.',
    modules: [
      {
        code: '1.1',
        order: 1,
        name: 'Haciendo que Python Hable',
        keyConcept: '`print()` — tu primera línea de código.',
        exercises: [
          {
            code: '1.1.1',
            order: 1,
            title: 'Tu primera línea',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Aprender haciendo: escribe exactamente lo que ves y pulsa ▶ EJECUTAR.',
            solutionCode: code('print("Hola, soy programador")'),
            expectedOutput: 'Hola, soy programador',
            feedback:
              '¡Lo hiciste! Acabas de escribir tu primera línea de código. print() hace que Python muestre texto en pantalla.',
            xp: 10,
          },
          {
            code: '1.1.2',
            order: 2,
            title: 'Ahora tú decides qué decir',
            type: ExerciseType.GUIDED_CODE,
            prompt: 'Haz que Python muestre tu nombre completo.',
            starterCode: code('print("___________")'),
            solutionCode: code('print("María González")'),
            xp: 15,
          },
          {
            code: '1.1.3',
            order: 3,
            title: 'Encabezado de documento',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Crea un encabezado para un documento profesional. Haz que Python muestre estas 3 líneas: CURRÍCULUM VITAE / Actualizado: Enero 2026 / Versión 1.0.',
            starterCode: code(
              'print("_________________")',
              'print("_________________")',
              'print("_________________")',
            ),
            solutionCode: code(
              'print("CURRÍCULUM VITAE")',
              'print("Actualizado: Enero 2026")',
              'print("Versión 1.0")',
            ),
            feedback:
              '¡Perfecto! Cada print() muestra una línea. Así podrías crear encabezados de documentos, reportes o presentaciones automáticamente.',
          },
        ],
      },
      {
        code: '1.2',
        order: 2,
        name: 'Haciendo Preguntas',
        keyConcept: '`input()` — pedir información al usuario.',
        exercises: [
          {
            code: '1.2.1',
            order: 1,
            title: 'Primera pregunta interactiva',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Ejecuta esta demostración y observa cómo input() guarda tu respuesta.',
            demoCode: code(
              'nombre = input("¿Cómo te llamas? ")',
              'print("Hola", nombre, "¡bienvenido!")',
            ),
            expectedOutput: code(
              '> ¿Cómo te llamas? Ana',
              '> Hola Ana ¡bienvenido!',
            ),
            feedback:
              'input() hace una pregunta y guarda la respuesta. Es como cuando llenas un formulario en línea.',
          },
          {
            code: '1.2.2',
            order: 2,
            title: 'Tu turno de preguntar',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Haz un programa que pregunte la edad y responda con ese dato.',
            solutionCode: code(
              'edad = input("¿Cuántos años tienes? ")',
              'print("Tienes", edad, "años")',
            ),
          },
          {
            code: '1.2.3',
            order: 3,
            title: 'Formulario de registro',
            type: ExerciseType.GUIDED_CODE,
            prompt: 'Crea un formulario básico que pida datos personales.',
            solutionCode: code(
              'print("=== FORMULARIO DE REGISTRO ===")',
              'nombre = input("Nombre completo: ")',
              'ciudad = input("Ciudad: ")',
              'print("Registro de", nombre, "en", ciudad, "completado")',
            ),
          },
        ],
      },
      {
        code: '1.3',
        order: 3,
        name: 'Haciendo Cálculos',
        keyConcept: 'Operadores aritméticos básicos.',
        exercises: [
          {
            code: '1.3.1',
            order: 1,
            title: 'Python como calculadora',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Ejecuta esta demostración interactiva y observa cada operación.',
            demoCode: code(
              '# Python puede hacer matemáticas:',
              'print(5 + 3)   # Suma',
              'print(10 - 4)  # Resta',
              'print(6 * 2)   # Multiplicación',
              'print(15 / 3)  # División',
            ),
            expectedOutput: code('8', '6', '12', '5.0'),
          },
          {
            code: '1.3.2',
            order: 2,
            title: 'Calcular presupuesto',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Tienes $5000 de presupuesto y gastaste $1200. ¿Cuánto te queda?',
            solutionCode: code(
              'presupuesto = 5000',
              'gastado = 1200',
              'restante = presupuesto - gastado',
              'print("Presupuesto restante: $", restante)',
            ),
          },
          {
            code: '1.3.3',
            order: 3,
            title: 'Convertir datos con input',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Este es un problema común. Corrige el código para que el doble se calcule bien.',
            demoCode: code(
              '# Esto NO funciona como esperas:',
              'cantidad = input("¿Cuántos? ")',
              'doble = cantidad * 2  # Error de lógica',
              'print("El doble es:", doble)',
            ),
            solutionCode: code(
              'cantidad = int(input("¿Cuántos? "))  # Convertir a número',
              'doble = cantidad * 2',
              'print("El doble es:", doble)',
            ),
            feedback:
              'input() siempre guarda TEXTO. Para hacer matemáticas, usa int() para convertir a número entero, o float() para números con decimales.',
          },
        ],
      },
      {
        code: '1.4',
        order: 4,
        name: 'Tu Primera App Completa',
        keyConcept: 'Proyecto final del Nivel 1.',
        exercises: [
          {
            code: '1.4.1',
            order: 1,
            title: 'Calculadora de Recursos',
            type: ExerciseType.LEVEL_PROJECT,
            prompt:
              'Proyecto universal: Calculadora de Recursos — aplicable a cualquier profesión, gestión de tiempo y costos.',
            solutionCode: code(
              'print("========================================")',
              'print("  CALCULADORA DE RECURSOS - V1.0")',
              'print("========================================")',
              '',
              '# Información del proyecto',
              'print("\\n--- DATOS DEL PROYECTO ---")',
              'nombre_proyecto = input("Nombre del proyecto: ")',
              'duracion_dias = int(input("Duración estimada (días): "))',
              '',
              '# Recursos necesarios',
              'print("\\n--- RECURSOS ---")',
              'personas = int(input("¿Cuántas personas trabajarán? "))',
              'horas_diarias = int(input("Horas diarias por persona: "))',
              'costo_hora = float(input("Costo por hora por persona: $"))',
              '',
              '# Cálculos',
              'total_horas_persona = duracion_dias * horas_diarias',
              'total_horas_proyecto = total_horas_persona * personas',
              'costo_total = total_horas_proyecto * costo_hora',
              '',
              '# Reporte',
              'print("\\n========================================")',
              'print("  REPORTE DE PROYECTO")',
              'print("========================================")',
              'print(f"Proyecto: {nombre_proyecto}")',
              'print(f"Duración: {duracion_dias} días")',
              'print(f"Equipo: {personas} personas")',
              'print(f"-" * 40)',
              'print(f"Horas por persona: {total_horas_persona} hrs")',
              'print(f"Total horas del proyecto: {total_horas_proyecto} hrs")',
              'print(f"COSTO TOTAL: ${costo_total}")',
              'print("=" * 40)',
            ),
            evaluationCriteria: [
              { criterion: 'Pide todos los datos', xp: 50 },
              { criterion: 'Realiza cálculos correctos', xp: 100 },
              { criterion: 'Muestra reporte completo', xp: 50 },
              { criterion: 'Usa conversiones (int, float)', xp: 50 },
              { criterion: 'Presenta información clara', xp: 25 },
            ],
            maxXp: 275,
          },
        ],
      },
    ],
  },

  {
    code: '2',
    order: 2,
    name: 'Tomando Decisiones',
    focus: 'if/elif/else — hacer que el programa decida',
    duration: '2-3 semanas',
    totalXp: 800,
    badge: 'Pensador Lógico',
    intro:
      'Ya sabes hacer que Python hable, escuche y calcule. Ahora le enseñarás a PENSAR y DECIDIR. Como cuando tú decides qué hacer según la situación.',
    modules: [
      {
        code: '2.1',
        order: 1,
        name: 'Decisiones Simples',
        keyConcept: '`if` — una sola condición.',
        exercises: [
          {
            code: '2.1.1',
            order: 1,
            title: 'Primera decisión',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Ejecuta la demostración. Luego cambia `edad = 15` y observa qué pasa (no muestra nada).',
            demoCode: code(
              'edad = 20',
              'if edad >= 18:',
              '    print("Eres mayor de edad")',
            ),
            expectedOutput: 'Eres mayor de edad',
            feedback:
              'if significa SI. Si la condición es verdadera, ejecuta el código. Si no, lo salta.',
          },
          {
            code: '2.1.2',
            order: 2,
            title: 'Tu primera decisión',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Verifica si un proyecto está dentro del presupuesto. Prueba cambiando costo a 12000 para ver el comportamiento.',
            solutionCode: code(
              'presupuesto = 10000',
              'costo = 8500',
              'if costo <= presupuesto:',
              '    print("✓ Proyecto aprobado - Dentro de presupuesto")',
            ),
          },
        ],
      },
      {
        code: '2.2',
        order: 2,
        name: 'Dos Caminos',
        keyConcept: '`if/else` — una opción u otra.',
        exercises: [
          {
            code: '2.2.1',
            order: 1,
            title: 'Dos opciones claras',
            type: ExerciseType.GUIDED_CODE,
            prompt: 'Ejecuta la demostración y observa qué rama se ejecuta.',
            demoCode: code(
              'hora = 14',
              'if hora < 12:',
              '    print("Buenos días")',
              'else:',
              '    print("Buenas tardes")',
            ),
            expectedOutput: 'Buenas tardes',
            feedback: 'else significa SI NO. Siempre hay una respuesta.',
          },
          {
            code: '2.2.2',
            order: 2,
            title: 'Verificar status',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Escribe un programa que verifique el estado de una tarea (completada/pendiente).',
            solutionCode: code(
              'tarea = input("Estado de la tarea (completada/pendiente): ")',
              'if tarea == "completada":',
              '    print("✓ Tarea finalizada")',
              '    print("Pasar a la siguiente")',
              'else:',
              '    print("⏳ Tarea pendiente")',
              '    print("Continuar trabajando")',
            ),
          },
        ],
      },
      {
        code: '2.3',
        order: 3,
        name: 'Múltiples Opciones',
        keyConcept: '`elif` — varias posibilidades.',
        exercises: [
          {
            code: '2.3.1',
            order: 1,
            title: 'Tres categorías',
            type: ExerciseType.GUIDED_CODE,
            prompt: 'Ejecuta y prueba con `puntos = 95`, luego `puntos = 60`.',
            demoCode: code(
              'puntos = 85',
              'if puntos >= 90:',
              '    print("Excelente")',
              'elif puntos >= 70:',
              '    print("Bueno")',
              'else:',
              '    print("Necesita mejorar")',
            ),
            expectedOutput: 'Bueno',
          },
          {
            code: '2.3.2',
            order: 2,
            title: 'Clasificación de prioridad',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Clasifica una tarea según su nivel de urgencia usando if/elif/else.',
            solutionCode: code(
              'urgencia = input("Nivel de urgencia (alta/media/baja): ")',
              'if urgencia == "alta":',
              '    print("🔴 PRIORIDAD MÁXIMA")',
              '    print("Atender de inmediato")',
              'elif urgencia == "media":',
              '    print("🟡 PRIORIDAD NORMAL")',
              '    print("Atender en el día")',
              'elif urgencia == "baja":',
              '    print("🟢 PRIORIDAD BAJA")',
              '    print("Atender cuando sea posible")',
              'else:',
              '    print("Nivel no reconocido")',
            ),
          },
          {
            code: '2.3.3',
            order: 3,
            title: 'Sistema de Evaluación de Proyectos',
            type: ExerciseType.LEVEL_PROJECT,
            prompt:
              'Ejercicio proyecto: clasifica un proyecto por presupuesto y evalúa su urgencia por el tiempo disponible.',
            solutionCode: code(
              'print("SISTEMA DE EVALUACIÓN DE PROYECTOS")',
              'print("=" * 40)',
              'nombre = input("Nombre del proyecto: ")',
              'presupuesto = float(input("Presupuesto total: $"))',
              'tiempo = int(input("Tiempo disponible (días): "))',
              '',
              '# Clasificar por presupuesto',
              'if presupuesto < 5000:',
              '    categoria = "PROYECTO PEQUEÑO"',
              '    equipo = "2-3 personas"',
              'elif presupuesto < 20000:',
              '    categoria = "PROYECTO MEDIANO"',
              '    equipo = "4-6 personas"',
              'else:',
              '    categoria = "PROYECTO GRANDE"',
              '    equipo = "7+ personas"',
              '',
              '# Evaluar tiempo',
              'if tiempo < 30:',
              '    urgencia = "URGENTE"',
              'elif tiempo < 90:',
              '    urgencia = "NORMAL"',
              'else:',
              '    urgencia = "PLANIFICADO"',
              '',
              'print("\\n--- EVALUACIÓN ---")',
              'print("Proyecto:", nombre)',
              'print("Categoría:", categoria)',
              'print("Equipo sugerido:", equipo)',
              'print("Urgencia:", urgencia)',
              'print("Presupuesto: $", presupuesto)',
              'print("Plazo:", tiempo, "días")',
            ),
          },
        ],
      },
    ],
  },

  {
    code: '3',
    order: 3,
    name: 'Automatizando Tareas',
    focus: 'Ciclos `for` — repetir sin escribir mil veces',
    duration: '3-4 semanas',
    totalXp: 1200,
    badge: 'Automatizador',
    intro:
      '¿Copiarías y pegarías el mismo código 100 veces? Los programadores usamos ciclos. Aprenderás a hacer en 3 líneas lo que tomaría 100.',
    modules: [
      {
        code: '3.1',
        order: 1,
        name: 'Repitiendo Tareas',
        keyConcept: '`for` básico con `range()`.',
        exercises: [
          {
            code: '3.1.1',
            order: 1,
            title: 'Ver la magia del ciclo',
            type: ExerciseType.GUIDED_CODE,
            prompt: 'Compara escribir tarea por tarea contra usar un ciclo.',
            demoCode: code(
              '# Sin ciclo (mal ejemplo):',
              'print("Tarea 1")',
              'print("Tarea 2")',
              'print("Tarea 3")',
              '# ... ¿97 veces más?',
              '',
              '# Con ciclo (bien):',
              'for i in range(1, 101):',
              '    print("Tarea", i)',
            ),
            feedback:
              'El ciclo repite automáticamente. ¡Ahorraste 97 líneas de código!',
          },
          {
            code: '3.1.2',
            order: 2,
            title: 'Tu primer ciclo',
            type: ExerciseType.GUIDED_CODE,
            prompt: 'Haz que Python muestre "Procesando..." 5 veces.',
            solutionCode: code(
              'for i in range(5):',
              '    print("Procesando...")',
            ),
          },
          {
            code: '3.1.3',
            order: 3,
            title: 'Lista numerada automática',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Genera un índice de contenidos numerado automáticamente con un ciclo.',
            solutionCode: code(
              'print("ÍNDICE DE CONTENIDOS")',
              'print("-" * 30)',
              'for capitulo in range(1, 11):',
              '    print(f"Capítulo {capitulo}. _____________")',
            ),
          },
        ],
      },
      {
        code: '3.2',
        order: 2,
        name: 'Procesando Listas de Datos',
        keyConcept: 'Ciclo para procesar varios datos.',
        exercises: [
          {
            code: '3.2.1',
            order: 1,
            title: 'Procesar lista de tareas',
            type: ExerciseType.GUIDED_CODE,
            prompt: 'Recorre una lista de tareas y muéstralas como viñetas.',
            solutionCode: code(
              'tareas = ["Revisar emails", "Preparar presentación", "Llamar a cliente", "Actualizar reporte"]',
              'print("Lista de pendientes:")',
              'for tarea in tareas:',
              '    print("•", tarea)',
            ),
          },
          {
            code: '3.2.2',
            order: 2,
            title: 'Procesar montos',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Recorre una lista de gastos y marca los que superan $1000.',
            solutionCode: code(
              'gastos = [150, 230, 890, 450, 1200]',
              'print("REVISIÓN DE GASTOS")',
              'for gasto in gastos:',
              '    print("Gasto: $", gasto)',
              '    if gasto > 1000:',
              '        print("  ⚠️ Gasto alto - Requiere justificación")',
            ),
          },
        ],
      },
      {
        code: '3.3',
        order: 3,
        name: 'Acumulando Resultados',
        keyConcept: 'Contadores y acumuladores.',
        exercises: [
          {
            code: '3.3.1',
            order: 1,
            title: 'Contar elementos',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Cuenta cuántas tareas hay en cada estado usando contadores.',
            solutionCode: code(
              'estados = ["completado", "pendiente", "completado", "en proceso", "completado", "pendiente"]',
              'completados = 0',
              'pendientes = 0',
              'for estado in estados:',
              '    if estado == "completado":',
              '        completados = completados + 1',
              '    elif estado == "pendiente":',
              '        pendientes = pendientes + 1',
              'print("Tareas completadas:", completados)',
              'print("Tareas pendientes:", pendientes)',
            ),
          },
          {
            code: '3.3.2',
            order: 2,
            title: 'Suma acumulativa',
            type: ExerciseType.GUIDED_CODE,
            prompt:
              'Suma una lista de montos con un acumulador y muestra el total corriente.',
            solutionCode: code(
              'montos = [250, 180, 420, 390, 150]',
              'total = 0',
              'print("Acumulando montos...")',
              'for monto in montos:',
              '    total = total + monto',
              '    print(f"Monto: ${monto} | Acumulado: ${total}")',
              'print(f"\\nTOTAL FINAL: ${total}")',
            ),
          },
        ],
      },
      {
        code: '3.4',
        order: 4,
        name: 'Proyecto Nivel 3 — Análisis de Datos',
        keyConcept:
          'Integra ciclos for, contadores, acumuladores, condicionales y cálculos.',
        exercises: [
          {
            code: '3.4.1',
            order: 1,
            title: 'Análisis de Datos',
            type: ExerciseType.LEVEL_PROJECT,
            prompt:
              'Sistema completo de procesamiento estadístico. Integra ciclos `for`, contadores, acumuladores, condicionales y cálculos para crear un sistema profesional de análisis.',
            requirements: [
              'Solicita cantidad variable de datos.',
              'Procesa cada dato con validaciones.',
              'Calcula suma, promedio, máximo y mínimo.',
              'Identifica valores fuera de rango.',
              'Genera reporte estadístico completo.',
            ],
            maxXp: 400,
          },
        ],
      },
    ],
  },

  {
    code: '4',
    order: 4,
    name: 'Programador Profesional',
    focus: 'Proyectos completos con menús y múltiples funcionalidades',
    duration: '4-6 semanas',
    totalXp: 2000,
    badge: 'Programador Profesional',
    intro:
      '¡Llegaste al nivel maestro! Aquí crearás programas completos y funcionales que podrías usar realmente en tu trabajo. Integrarás todo lo aprendido: entrada/salida, decisiones, ciclos, y lo llevarás a un nivel profesional con menús interactivos y gestión de datos.',
    modules: [
      {
        code: '4.1',
        order: 1,
        name: 'Proyecto final — Sistema de Gestión Completo',
        keyConcept: 'Aplicación profesional multi-funcional.',
        exercises: [
          {
            code: '4.1.1',
            order: 1,
            title: 'Sistema de Gestión Completo',
            type: ExerciseType.LEVEL_PROJECT,
            prompt:
              'Aplicación profesional multi-funcional: crea un sistema de gestión con menú persistente.',
            requirements: [
              'Menú principal: interfaz de navegación con 5 opciones.',
              'Agregar registros: captura de datos con validación.',
              'Ver registros: lista completa numerada.',
              'Buscar: sistema de búsqueda por palabra clave.',
              'Estadísticas: cálculos de total, promedio, máximo y mínimo.',
              'Salir: cierre controlado del programa.',
            ],
            concepts: [
              'Ciclo `while True` para menú persistente.',
              'Listas para almacenar múltiples registros.',
              'Condicionales `if/elif/else` para navegación.',
              'Ciclos `for` para procesar datos.',
              'Acumuladores y contadores.',
              'Búsqueda en listas.',
              'Validación de entrada de usuario.',
              'Formateo profesional de salida.',
            ],
            maxXp: 2000,
          },
        ],
      },
    ],
  },
];
