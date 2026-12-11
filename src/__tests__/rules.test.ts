import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES } from '../data/exercises';
import { PLANS } from '../data/plans';
import { formatDaysAgo, formatEstimate } from '../format';
import {
  dayKey,
  daysBetween,
  estimateMinutes,
  lastPerformedAt,
  lastSession,
  restConflicts,
  sessionMinutes,
  suggestPlan,
} from '../rules';
import type { PlanId, Session } from '../types';
import { completeSet, createWorkout, skipSlot, toFinishedSession } from '../workout';

/** אימון מלא שהתחיל בזמן נתון (שעון מקומי) ונמשך 52 דקות */
function fullSession(planId: PlanId, startLocal: string): Session {
  const start = new Date(startLocal);
  const end = new Date(start.getTime() + 52 * 60_000);
  let active = createWorkout(planId, start, `${planId}-${startLocal}`);
  while (active.slotIndex < active.session.slots.length) active = completeSet(active, end);
  return toFinishedSession(active, end);
}

const NOW = new Date('2026-12-11T18:00:00');

describe('האימון המוצע', () => {
  it('בלי היסטוריה מציעים A', () => {
    expect(suggestPlan([])).toBe('A');
  });

  it('אחרי B מציעים A, ואחרי A מציעים B', () => {
    expect(suggestPlan([fullSession('B', '2026-12-09T17:00:00')])).toBe('A');
    expect(suggestPlan([fullSession('A', '2026-12-09T17:00:00')])).toBe('B');
  });

  it('האחרון נקבע לפי שעת ההתחלה, לא לפי הסדר ברשימה', () => {
    const sessions = [
      fullSession('B', '2026-12-10T17:00:00'),
      fullSession('A', '2026-12-08T17:00:00'),
    ];
    expect(lastSession(sessions)!.planId).toBe('B');
    expect(suggestPlan(sessions)).toBe('A');
  });
});

describe('כלל המנוחה', () => {
  it('אותו אימון יומיים ברצף מפר את הכלל', () => {
    const sessions = [fullSession('A', '2026-12-10T17:00:00')];
    expect(restConflicts('A', sessions, SEED_EXERCISES, NOW)).toEqual(['legs', 'triceps', 'back']);
  });

  it('האימון ההפוך לא מפר, כי בטן פטורה', () => {
    const sessions = [fullSession('A', '2026-12-10T17:00:00')];
    expect(restConflicts('B', sessions, SEED_EXERCISES, NOW)).toEqual([]);
  });

  it('אימון מלפני יומיים לא מפר', () => {
    const sessions = [fullSession('A', '2026-12-09T17:00:00')];
    expect(restConflicts('A', sessions, SEED_EXERCISES, NOW)).toEqual([]);
  });

  it('שריר שדילגו על כל התרגילים שלו לא נחשב כעבד', () => {
    const start = new Date('2026-12-10T17:00:00');
    let active = createWorkout('B', start, 'x');
    // מדלגים על ארבעת תרגילי החזה ומבצעים את השאר
    for (let i = 0; i < 4; i++) active = skipSlot(active, start);
    while (active.slotIndex < active.session.slots.length) active = completeSet(active, start);
    const sessions = [toFinishedSession(active, start)];
    expect(restConflicts('B', sessions, SEED_EXERCISES, NOW)).toEqual(['shoulders', 'biceps']);
  });
});

describe('יום האימון', () => {
  it('נקבע לפי שעת ההתחלה באזור הזמן של המכשיר, גם סמוך לחצות', () => {
    expect(dayKey(new Date('2026-12-10T23:50:00'))).toBe('2026-12-10');
    expect(dayKey(new Date('2026-12-11T00:10:00'))).toBe('2026-12-11');
    // נשמר כ-ISO (UTC) ועדיין חוזר ליום המקומי
    expect(dayKey(new Date('2026-12-11T00:10:00').toISOString())).toBe('2026-12-11');
  });

  it('אימון שהתחיל אתמול ב-23:50 נחשב לאתמול', () => {
    const sessions = [fullSession('A', '2026-12-10T23:50:00')];
    expect(daysBetween(sessions[0].startedAt, NOW)).toBe(1);
    expect(restConflicts('A', sessions, SEED_EXERCISES, NOW)).not.toEqual([]);
  });

  it('ימים בין תאריכים נספרים לפי ימי לוח', () => {
    expect(daysBetween('2026-12-11T00:05:00', NOW)).toBe(0);
    expect(daysBetween('2026-12-09T23:59:00', NOW)).toBe(2);
  });
});

describe('מתי תרגיל בוצע לאחרונה', () => {
  it('מחזיר את האימון האחרון שבו בוצע לפחות סט אחד', () => {
    const older = fullSession('B', '2026-11-29T17:00:00');
    const newer = fullSession('B', '2026-12-06T17:00:00');
    expect(lastPerformedAt('pec-fly', [newer, older])).toBe(newer.startedAt);
    expect(lastPerformedAt('push-up', [newer, older])).toBeUndefined();

    const start = new Date('2026-12-10T17:00:00');
    const skipped = toFinishedSession(skipSlot(createWorkout('B', start, 's'), start), start);
    expect(lastPerformedAt('pec-fly', [newer, skipped])).toBe(newer.startedAt);
  });
});

describe('משך וניסוחים', () => {
  it('משך אימון בדקות', () => {
    expect(sessionMinutes(fullSession('A', '2026-12-09T17:00:00'))).toBe(52);
  });

  it('משך משוער: שתי דקות לסט בלי היסטוריה, אחרת ממוצע האימונים האחרונים', () => {
    expect(estimateMinutes(PLANS.B, [])).toBe(56);
    expect(estimateMinutes(PLANS.B, [fullSession('B', '2026-12-09T17:00:00')])).toBe(52);
    // אימון שנקטע אחרי כמה סטים לא משפיע על ההערכה
    const start = new Date('2026-12-10T17:00:00');
    let cut = createWorkout('B', start, 'cut');
    cut = completeSet(cut, start);
    const short = toFinishedSession(cut, new Date(start.getTime() + 60_000));
    expect(estimateMinutes(PLANS.B, [short])).toBe(56);
    expect(formatEstimate(56)).toBe('כשעה');
    expect(formatEstimate(43)).toBe('כ-45 דקות');
  });

  it('לפני כמה זמן', () => {
    expect(formatDaysAgo(0)).toBe('היום');
    expect(formatDaysAgo(1)).toBe('אתמול');
    expect(formatDaysAgo(2)).toBe('לפני יומיים');
    expect(formatDaysAgo(5)).toBe('לפני 5 ימים');
    expect(formatDaysAgo(12)).toBe('לפני 12 יום');
    expect(formatDaysAgo(21)).toBe('לפני 3 שבועות');
  });
});
