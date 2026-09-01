import {
  LIFE_REGEN_INTERVAL_MS,
  MAX_LIVES,
  nextLifeAt,
  regenerateLives,
} from './lives.util';

const H = 60 * 60 * 1000;
const base = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number) => new Date(base.getTime() + ms);

describe('regenerateLives', () => {
  it('no cambia nada si no ha pasado un intervalo completo', () => {
    const r = regenerateLives(2, base, at(3 * H));
    expect(r.lives).toBe(2);
    expect(r.refreshedAt).toEqual(base);
  });

  it('regenera 1 vida a las 4 horas y avanza el anclaje 4 h', () => {
    const r = regenerateLives(2, base, at(4 * H));
    expect(r.lives).toBe(3);
    expect(r.refreshedAt).toEqual(at(4 * H));
  });

  it('regenera varias vidas por intervalos completos y conserva el sobrante', () => {
    const r = regenerateLives(1, base, at(9 * H)); // 2 intervalos + 1 h
    expect(r.lives).toBe(3);
    expect(r.refreshedAt).toEqual(at(8 * H));
  });

  it('no pasa del tope y ancla el temporizador a "now" al llenarse', () => {
    const now = at(100 * H);
    const r = regenerateLives(4, base, now);
    expect(r.lives).toBe(MAX_LIVES);
    expect(r.refreshedAt).toEqual(now);
  });

  it('si ya está al tope, mueve el anclaje a "now"', () => {
    const now = at(2 * H);
    const r = regenerateLives(MAX_LIVES, base, now);
    expect(r.lives).toBe(MAX_LIVES);
    expect(r.refreshedAt).toEqual(now);
  });

  it('sin anclaje previo, no regenera y ancla a "now"', () => {
    const now = at(5 * H);
    const r = regenerateLives(3, undefined, now);
    expect(r.lives).toBe(3);
    expect(r.refreshedAt).toEqual(now);
  });

  it('nextLifeAt es null al tope y refreshedAt + 4 h si falta', () => {
    expect(nextLifeAt({ lives: MAX_LIVES, refreshedAt: base })).toBeNull();
    expect(nextLifeAt({ lives: 2, refreshedAt: base })).toEqual(
      new Date(base.getTime() + LIFE_REGEN_INTERVAL_MS),
    );
  });
});
