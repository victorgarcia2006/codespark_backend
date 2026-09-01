import { BadgeCategory, BadgeRuleKind } from '../progress/schemas/badge.schema';

/**
 * Catálogo de insignias, transcrito de codespark_curriculum_seed.md.
 *
 * Solo se otorgan automáticamente las que tienen `rule.kind != MANUAL`:
 * - Las 4 insignias de nivel (al completar todos los ejercicios del nivel).
 * - "Rompiendo Estereotipos" (nivel 3 completo + gender = female).
 * - "Racha Imparable" (racha de 30 días).
 *
 * El resto (rankings mensuales, ligas Diamante, y los "logros generales" cuyo
 * criterio no está especificado en el documento) queda como catálogo curado
 * — MANUAL — y fuera del alcance del MVP.
 */
export interface SeedBadge {
  code: string;
  name: string;
  requirement?: string;
  impact?: string;
  rewardXp?: number;
  category: BadgeCategory;
  rule?: { kind: BadgeRuleKind; levelCode?: string; streakDays?: number };
  note?: string;
}

export const BADGES: SeedBadge[] = [
  // --- Insignias de nivel (índice de niveles del documento) ---
  {
    code: 'level-1-primera-linea',
    name: 'Primera Línea',
    requirement: 'Completar el Nivel 1: De Cero a Código',
    category: BadgeCategory.LEVEL,
    rule: { kind: BadgeRuleKind.LEVEL_COMPLETE, levelCode: '1' },
  },
  {
    code: 'level-2-pensador-logico',
    name: 'Pensador Lógico',
    requirement: 'Completar el Nivel 2: Tomando Decisiones',
    category: BadgeCategory.LEVEL,
    rule: { kind: BadgeRuleKind.LEVEL_COMPLETE, levelCode: '2' },
  },
  {
    code: 'level-3-automatizador',
    name: 'Automatizador',
    requirement: 'Completar el Nivel 3: Automatizando Tareas',
    category: BadgeCategory.LEVEL,
    rule: { kind: BadgeRuleKind.LEVEL_COMPLETE, levelCode: '3' },
  },
  {
    code: 'level-4-programador-profesional',
    name: 'Programador Profesional',
    requirement: 'Completar el Nivel 4: Programador Profesional',
    category: BadgeCategory.LEVEL,
    rule: { kind: BadgeRuleKind.LEVEL_COMPLETE, levelCode: '4' },
  },

  // --- Logros especiales — inclusión femenina en STEM ---
  {
    code: 'codificadora-del-mes',
    name: 'Codificadora del Mes',
    requirement: 'Mujer con más XP del mes',
    impact: 'Reconocimiento público + 500 XP',
    rewardXp: 500,
    category: BadgeCategory.FEMALE_INCLUSION,
    rule: { kind: BadgeRuleKind.MANUAL },
    note: 'Requiere ranking mensual — curado, fuera del MVP.',
  },
  {
    code: 'pionera-stem',
    name: 'Pionera STEM',
    requirement: 'Primera mujer de su profesión en completar nivel 4',
    impact: 'Badge exclusivo + 300 XP',
    rewardXp: 300,
    category: BadgeCategory.FEMALE_INCLUSION,
    rule: { kind: BadgeRuleKind.MANUAL },
    note: 'Requiere consulta "primera de su profesión" entre usuarios — curado por ahora.',
  },
  {
    code: 'rompiendo-estereotipos',
    name: 'Rompiendo Estereotipos',
    requirement: 'Completar nivel 3 como mujer',
    impact: 'Insignia especial + 200 XP',
    rewardXp: 200,
    category: BadgeCategory.FEMALE_INCLUSION,
    rule: { kind: BadgeRuleKind.LEVEL_COMPLETE_AS_FEMALE, levelCode: '3' },
  },
  {
    code: 'lider-tech',
    name: 'Líder Tech',
    requirement: 'Alcanzar liga Diamante como mujer',
    impact: 'Badge de élite + 400 XP',
    rewardXp: 400,
    category: BadgeCategory.FEMALE_INCLUSION,
    rule: { kind: BadgeRuleKind.MANUAL },
    note: 'Depende de ligas — fuera del MVP (ver CLAUDE.md).',
  },

  // --- Logros generales ---
  {
    code: 'primera-linea-de-codigo',
    name: 'Primera Línea de Código',
    requirement: 'Logro general (criterio no especificado en el documento)',
    rewardXp: 10,
    category: BadgeCategory.GENERAL,
    rule: { kind: BadgeRuleKind.MANUAL },
  },
  {
    code: 'maestro-del-print',
    name: 'Maestro del Print',
    requirement: 'Logro general (criterio no especificado en el documento)',
    rewardXp: 50,
    category: BadgeCategory.GENERAL,
    rule: { kind: BadgeRuleKind.MANUAL },
  },
  {
    code: 'oyente-activo',
    name: 'Oyente Activo (dominio de input)',
    requirement: 'Logro general (criterio no especificado en el documento)',
    rewardXp: 75,
    category: BadgeCategory.GENERAL,
    rule: { kind: BadgeRuleKind.MANUAL },
  },
  {
    code: 'coleccionista-de-datos',
    name: 'Coleccionista de Datos',
    requirement: 'Logro general (criterio no especificado en el documento)',
    rewardXp: 100,
    category: BadgeCategory.GENERAL,
    rule: { kind: BadgeRuleKind.MANUAL },
  },
  {
    code: 'calculador-experto',
    name: 'Calculador Experto',
    requirement: 'Logro general (criterio no especificado en el documento)',
    rewardXp: 100,
    category: BadgeCategory.GENERAL,
    rule: { kind: BadgeRuleKind.MANUAL },
  },
  {
    code: 'decisiones-inteligentes',
    name: 'Decisiones Inteligentes',
    requirement: 'Logro general (criterio no especificado en el documento)',
    rewardXp: 150,
    category: BadgeCategory.GENERAL,
    rule: { kind: BadgeRuleKind.MANUAL },
  },
  {
    code: 'automatizador-logro',
    name: 'Automatizador',
    requirement: 'Logro general (criterio no especificado en el documento)',
    rewardXp: 200,
    category: BadgeCategory.GENERAL,
    rule: { kind: BadgeRuleKind.MANUAL },
    note: 'Homónimo de la insignia de Nivel 3.',
  },
  {
    code: 'racha-imparable',
    name: 'Racha Imparable (30 días)',
    requirement: 'Racha de 30 días consecutivos',
    rewardXp: 300,
    category: BadgeCategory.GENERAL,
    rule: { kind: BadgeRuleKind.STREAK_DAYS, streakDays: 30 },
  },
  {
    code: 'proyecto-profesional',
    name: 'Proyecto Profesional',
    requirement: 'Logro general (criterio no especificado en el documento)',
    rewardXp: 500,
    category: BadgeCategory.GENERAL,
    rule: { kind: BadgeRuleKind.MANUAL },
  },
];
