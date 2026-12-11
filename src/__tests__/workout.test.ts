import { describe, expect, it } from 'vitest';
import { PLANS, totalSets } from '../data/plans';
import type { ActiveWorkout } from '../types';
import {
  canUndo,
  completeSet,
  createWorkout,
  endEarly,
  isFinished,
  setsDoneTotal,
  skipSlot,
  swapExercise,
  toFinishedSession,
  undoSet,
} from '../workout';

const START = new Date('2026-12-11T17:00:00');
const LATER = new Date('2026-12-11T17:55:00');

function press(active: ActiveWorkout, times: number): ActiveWorkout {
  for (let i = 0; i < times; i++) active = completeSet(active, LATER);
  return active;
}

describe('לוגיקת האימון', () => {
  it('אימון חדש מתחיל במשבצת הראשונה עם תרגילי ברירת המחדל', () => {
    const active = createWorkout('B', START, 'id');
    expect(active.slotIndex).toBe(0);
    expect(active.session.slots.map((s) => s.exerciseId)).toEqual(
      PLANS.B.slots.map((s) => s.defaultExerciseId),
    );
    expect(canUndo(active)).toBe(false);
    expect(isFinished(active)).toBe(false);
  });

  it('אימון B מלא: 28 לחיצות "הבא", לא פחות', () => {
    let active = press(createWorkout('B', START, 'id'), 27);
    expect(isFinished(active)).toBe(false);
    active = press(active, 1);
    expect(isFinished(active)).toBe(true);
    expect(setsDoneTotal(active.session)).toBe(28);
    expect(active.session.slots.every((s) => s.status === 'done')).toBe(true);
    expect(active.session.finishedAt).toBe(LATER.toISOString());
  });

  it('אימון A מלא: 31 לחיצות', () => {
    const active = press(createWorkout('A', START, 'id'), totalSets(PLANS.A));
    expect(isFinished(active)).toBe(true);
    expect(press(active, 1)).toBe(active);
  });

  it('"הבא" עובר סט ואז תרגיל', () => {
    let active = press(createWorkout('B', START, 'id'), 2);
    expect(active.slotIndex).toBe(0);
    expect(active.session.slots[0]).toMatchObject({ setsDone: 2, status: 'partial' });
    active = press(active, 1);
    expect(active.slotIndex).toBe(1);
    expect(active.session.slots[0]).toMatchObject({ setsDone: 3, status: 'done' });
  });

  it('דילוג בלי סטים נותן skipped, ואחרי סט אחד partial', () => {
    let active = skipSlot(createWorkout('B', START, 'id'), LATER);
    expect(active.slotIndex).toBe(1);
    expect(active.session.slots[0].status).toBe('skipped');

    active = skipSlot(press(active, 1), LATER);
    expect(active.slotIndex).toBe(2);
    expect(active.session.slots[1]).toMatchObject({ setsDone: 1, status: 'partial' });
  });

  it('אימון עם דילוג מסתיים ונחשב כבוצע', () => {
    let active = skipSlot(createWorkout('B', START, 'id'), LATER);
    active = press(active, 25);
    expect(isFinished(active)).toBe(true);
    const session = toFinishedSession(active, LATER);
    expect(session.finishedAt).toBeDefined();
    expect(session.slots.filter((s) => s.status === 'skipped')).toHaveLength(1);
  });

  it('"חזרה סט אחד" בתוך תרגיל', () => {
    const active = undoSet(press(createWorkout('B', START, 'id'), 2));
    expect(active.slotIndex).toBe(0);
    expect(active.session.slots[0].setsDone).toBe(1);
  });

  it('"חזרה סט אחד" חוצה גבול בין תרגילים', () => {
    const active = undoSet(press(createWorkout('B', START, 'id'), 3));
    expect(active.slotIndex).toBe(0);
    expect(active.session.slots[0]).toMatchObject({ setsDone: 2, status: 'partial' });
  });

  it('"חזרה" אחרי דילוג מחזירה לתרגיל בלי למחוק סטים', () => {
    const skipped = skipSlot(press(createWorkout('B', START, 'id'), 1), LATER);
    const active = undoSet(skipped);
    expect(active.slotIndex).toBe(0);
    expect(active.session.slots[0].setsDone).toBe(1);
  });

  it('"חזרה" ממסך הסיום מחזירה לסט האחרון ומבטלת את שעת הסיום', () => {
    const active = undoSet(press(createWorkout('B', START, 'id'), 28));
    expect(isFinished(active)).toBe(false);
    expect(active.slotIndex).toBe(8);
    expect(active.session.slots[8].setsDone).toBe(2);
    expect(active.session.finishedAt).toBeUndefined();
  });

  it('רצף של "הבא" ו"חזרה" מחזיר בדיוק לאותו מצב', () => {
    const before = press(createWorkout('A', START, 'id'), 7);
    let active = press(before, 9);
    for (let i = 0; i < 9; i++) active = undoSet(active);
    expect(active).toEqual(before);
  });

  it('החלפת תרגיל משנה רק את המשבצת הנוכחית, והסטים והחזרות נשארים לפי המשבצת', () => {
    const before = press(createWorkout('B', START, 'id'), 7); // משבצת 3, אחרי סט אחד
    const active = swapExercise(before, 'push-up');
    expect(active.slotIndex).toBe(2);
    expect(active.session.slots[2]).toMatchObject({ exerciseId: 'push-up', setsDone: 1 });
    expect(active.session.slots.filter((s) => s.exerciseId === 'push-up')).toHaveLength(1);
    // עדיין שלושה סטים במשבצת, ועדיין 28 בסך הכול
    expect(isFinished(press(active, 21))).toBe(true);
    // אימון חדש חוזר לברירת המחדל: ההחלפה חלה על האימון הנוכחי בלבד
    expect(createWorkout('B', LATER, 'next').session.slots[2].exerciseId).toBe('flat-press');
    expect(PLANS.B.slots[2].defaultExerciseId).toBe('flat-press');
  });

  it('תרגיל ברירת מחדל מושבת מוחלף בחלופה הפעילה הראשונה', () => {
    const disabled = new Set(['flat-press', 'machine-chest-press']);
    const active = createWorkout('B', START, 'id', (id) => !disabled.has(id));
    expect(active.session.slots[2].exerciseId).toBe('dumbbell-bench-press');
    expect(active.session.slots[0].exerciseId).toBe('pec-fly');
    // אם הכול מושבת, נשארים עם ברירת המחדל
    expect(createWorkout('B', START, 'id', () => false).session.slots[2].exerciseId).toBe('flat-press');
  });

  it('סיום מוקדם מדלג על מה שנשאר', () => {
    const active = endEarly(press(createWorkout('B', START, 'id'), 4), LATER);
    expect(isFinished(active)).toBe(true);
    expect(setsDoneTotal(active.session)).toBe(4);
    expect(active.session.slots.map((s) => s.status).slice(0, 3)).toEqual([
      'done',
      'partial',
      'skipped',
    ]);
  });
});
