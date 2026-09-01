import { computeStreak, streakBonusFor } from './streak.util';

const day = (d: string) => new Date(`2026-03-${d}T12:00:00.000Z`);

describe('streakBonusFor', () => {
  it('otorga bono solo en los hitos 1 / 7 / 30', () => {
    expect(streakBonusFor(1)).toBe(5);
    expect(streakBonusFor(7)).toBe(50);
    expect(streakBonusFor(30)).toBe(200);
    expect(streakBonusFor(2)).toBe(0);
    expect(streakBonusFor(8)).toBe(0);
  });
});

describe('computeStreak', () => {
  it('primera actividad: racha 1 y bono de día 1', () => {
    const r = computeStreak(0, undefined, day('10'));
    expect(r).toMatchObject({ streak: 1, changed: true, bonusXp: 5 });
    expect(r.lastStreakDate).toEqual(day('10'));
  });

  it('misma fecha: sin cambios', () => {
    const r = computeStreak(4, day('10'), new Date('2026-03-10T23:00:00Z'));
    expect(r).toMatchObject({ streak: 4, changed: false, bonusXp: 0 });
    expect(r.lastStreakDate).toEqual(day('10'));
  });

  it('día siguiente: racha + 1, sin bono si no toca hito', () => {
    const r = computeStreak(4, day('10'), day('11'));
    expect(r).toMatchObject({ streak: 5, changed: true, bonusXp: 0 });
  });

  it('día siguiente que llega a 7: bono de +50', () => {
    const r = computeStreak(6, day('10'), day('11'));
    expect(r).toMatchObject({ streak: 7, bonusXp: 50 });
  });

  it('hueco de 2+ días: racha se reinicia a 1 con bono de día 1', () => {
    const r = computeStreak(9, day('10'), day('13'));
    expect(r).toMatchObject({ streak: 1, changed: true, bonusXp: 5 });
  });
});
