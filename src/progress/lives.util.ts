export const MAX_LIVES = 5;
export const LIFE_REGEN_INTERVAL_MS = 4 * 60 * 60 * 1000; // 4 horas

export interface LivesState {
  lives: number;
  /** Anclaje desde el cual se cuenta la siguiente vida regenerada. */
  refreshedAt: Date;
}

/**
 * Aplica la regeneración pasiva: +1 vida cada 4 h, tope de 5.
 *
 * - Si ya está al tope, el anclaje se mueve a `now` (el temporizador solo corre
 *   cuando falta al menos una vida).
 * - Si se regeneraron vidas pero no se llegó al tope, el anclaje avanza solo por
 *   los intervalos completos consumidos (el sobrante se conserva).
 */
export function regenerateLives(
  storedLives: number,
  livesRefreshedAt: Date | undefined | null,
  now: Date = new Date(),
  max: number = MAX_LIVES,
  intervalMs: number = LIFE_REGEN_INTERVAL_MS,
): LivesState {
  const lives = clamp(storedLives, 0, max);

  if (lives >= max) {
    return { lives: max, refreshedAt: now };
  }

  if (!livesRefreshedAt) {
    return { lives, refreshedAt: now };
  }

  const elapsed = now.getTime() - livesRefreshedAt.getTime();
  if (elapsed <= 0) {
    return { lives, refreshedAt: livesRefreshedAt };
  }

  const regenerated = Math.floor(elapsed / intervalMs);
  if (regenerated <= 0) {
    return { lives, refreshedAt: livesRefreshedAt };
  }

  const newLives = Math.min(max, lives + regenerated);
  if (newLives >= max) {
    return { lives: max, refreshedAt: now };
  }

  return {
    lives: newLives,
    refreshedAt: new Date(
      livesRefreshedAt.getTime() + regenerated * intervalMs,
    ),
  };
}

/** Momento en que llega la próxima vida, o null si ya está al tope. */
export function nextLifeAt(
  state: LivesState,
  max: number = MAX_LIVES,
  intervalMs: number = LIFE_REGEN_INTERVAL_MS,
): Date | null {
  if (state.lives >= max) return null;
  return new Date(state.refreshedAt.getTime() + intervalMs);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
