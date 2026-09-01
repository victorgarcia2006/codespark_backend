/**
 * Bonos de XP por racha (mecánica estilo Duolingo del documento de currículum):
 * 1 día → +5 · 7 días → +50 · 30 días → +200.
 */
export const STREAK_BONUS_XP: Record<number, number> = {
  1: 5,
  7: 50,
  30: 200,
};

export function streakBonusFor(streak: number): number {
  return STREAK_BONUS_XP[streak] ?? 0;
}

export interface StreakResult {
  streak: number;
  changed: boolean;
  bonusXp: number;
  lastStreakDate: Date;
}

/** Día calendario en UTC, para que el cálculo sea determinista. */
function utcDayIndex(date: Date): number {
  return Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) /
      86_400_000,
  );
}

/**
 * Recalcula la racha diaria a partir de la última fecha contada.
 *
 * - Mismo día: sin cambios.
 * - Día siguiente: racha + 1 (con bono si toca 1/7/30).
 * - Hueco de 2+ días o primera vez: racha = 1 (bono de día 1).
 */
export function computeStreak(
  currentStreak: number,
  lastStreakDate: Date | undefined | null,
  now: Date = new Date(),
): StreakResult {
  const today = utcDayIndex(now);

  if (!lastStreakDate) {
    return {
      streak: 1,
      changed: true,
      bonusXp: streakBonusFor(1),
      lastStreakDate: now,
    };
  }

  const diff = today - utcDayIndex(lastStreakDate);

  if (diff <= 0) {
    return {
      streak: currentStreak,
      changed: false,
      bonusXp: 0,
      lastStreakDate,
    };
  }

  if (diff === 1) {
    const streak = currentStreak + 1;
    return {
      streak,
      changed: true,
      bonusXp: streakBonusFor(streak),
      lastStreakDate: now,
    };
  }

  return {
    streak: 1,
    changed: true,
    bonusXp: streakBonusFor(1),
    lastStreakDate: now,
  };
}
