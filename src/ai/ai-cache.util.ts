/**
 * Caché en memoria con TTL y tope de tamaño. Solo se guardan resultados
 * exitosos de la IA — nunca los fallbacks — para no "congelar" un fallo
 * transitorio.
 */
export class TtlCache<T> {
  private readonly store = new Map<string, { value: T; expiresAt: number }>();

  constructor(
    private readonly ttlMs: number = 15 * 60 * 1000,
    private readonly maxEntries: number = 500,
  ) {}

  get(key: string, now: number = Date.now()): T | undefined {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt <= now) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value;
  }

  set(key: string, value: T, ttlMs?: number, now: number = Date.now()): void {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) this.store.delete(oldest);
    }
    this.store.set(key, { value, expiresAt: now + (ttlMs ?? this.ttlMs) });
  }

  clear(): void {
    this.store.clear();
  }
}

/**
 * Límite de llamadas a la IA por usuario en una ventana deslizante, para no
 * agotar la cuota gratuita durante las pruebas del piloto. Al superar el
 * límite, el AiService cae al fallback (nunca lanza error al usuario).
 */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly maxCalls: number = 20,
    private readonly windowMs: number = 5 * 60 * 1000,
  ) {}

  /** Devuelve true si la llamada está permitida (y la contabiliza). */
  tryConsume(key: string, now: number = Date.now()): boolean {
    const since = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((t) => t > since);
    if (recent.length >= this.maxCalls) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }

  reset(): void {
    this.hits.clear();
  }
}
