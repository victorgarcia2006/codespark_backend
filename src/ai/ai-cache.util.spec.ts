import { RateLimiter, TtlCache } from './ai-cache.util';

describe('TtlCache', () => {
  it('devuelve el valor guardado antes de expirar y undefined después', () => {
    const cache = new TtlCache<string>(1000);
    cache.set('k', 'v', undefined, 0);
    expect(cache.get('k', 500)).toBe('v');
    expect(cache.get('k', 1000)).toBeUndefined();
    expect(cache.get('k', 1200)).toBeUndefined();
  });

  it('acepta un TTL por entrada', () => {
    const cache = new TtlCache<string>(10_000);
    cache.set('k', 'v', 100, 0);
    expect(cache.get('k', 50)).toBe('v');
    expect(cache.get('k', 150)).toBeUndefined();
  });

  it('desaloja la entrada más antigua al llegar al tope', () => {
    const cache = new TtlCache<number>(10_000, 2);
    cache.set('a', 1, undefined, 0);
    cache.set('b', 2, undefined, 0);
    cache.set('c', 3, undefined, 0);
    expect(cache.get('a', 1)).toBeUndefined();
    expect(cache.get('b', 1)).toBe(2);
    expect(cache.get('c', 1)).toBe(3);
  });
});

describe('RateLimiter', () => {
  it('permite hasta maxCalls en la ventana y luego bloquea', () => {
    const rl = new RateLimiter(3, 1000);
    expect(rl.tryConsume('u1', 0)).toBe(true);
    expect(rl.tryConsume('u1', 10)).toBe(true);
    expect(rl.tryConsume('u1', 20)).toBe(true);
    expect(rl.tryConsume('u1', 30)).toBe(false);
  });

  it('vuelve a permitir cuando la ventana se desliza', () => {
    const rl = new RateLimiter(2, 1000);
    expect(rl.tryConsume('u1', 0)).toBe(true);
    expect(rl.tryConsume('u1', 100)).toBe(true);
    expect(rl.tryConsume('u1', 200)).toBe(false);
    expect(rl.tryConsume('u1', 1101)).toBe(true); // las de 0 y 100 ya expiraron
  });

  it('cuenta por usuario', () => {
    const rl = new RateLimiter(1, 1000);
    expect(rl.tryConsume('u1', 0)).toBe(true);
    expect(rl.tryConsume('u2', 0)).toBe(true);
    expect(rl.tryConsume('u1', 1)).toBe(false);
  });
});
