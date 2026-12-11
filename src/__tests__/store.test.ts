import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '../types';

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

let storage: MemoryStorage;

/** טוען עותק חדש של ה-store, כמו פתיחה מחדש של האפליקציה */
async function openApp() {
  vi.resetModules();
  return import('../store');
}

const SESSION: Session = {
  id: 's1',
  planId: 'B',
  startedAt: '2026-12-09T17:00:00.000Z',
  finishedAt: '2026-12-09T17:52:00.000Z',
  slots: [
    { slotId: 'B1', exerciseId: 'pec-fly', setsDone: 3, status: 'done' },
    { slotId: 'B2', exerciseId: 'chest-dips', setsDone: 0, status: 'skipped' },
  ],
};

beforeEach(() => {
  storage = new MemoryStorage();
  vi.stubGlobal('localStorage', storage);
});

describe('שכבת האחסון', () => {
  it('מתחילה ריקה, עם המאגר המלא וברירת מחדל של דקה לבטן', async () => {
    const store = await openApp();
    expect(store.getState().sessions).toEqual([]);
    expect(store.getState().active).toBeNull();
    expect(store.getState().settings.plankDurationSec).toBe(60);
    expect(store.selectExercises(store.getState()).length).toBeGreaterThan(19);
  });

  it('שינויים נשמרים ונטענים בפתיחה מחדש', async () => {
    const first = await openApp();
    first.update((s) => ({
      ...s,
      sessions: [SESSION],
      active: { session: { ...SESSION, id: 's2', finishedAt: undefined }, slotIndex: 1 },
      settings: { plankDurationSec: 90 },
    }));

    const second = await openApp();
    expect(second.getState().sessions).toEqual([SESSION]);
    expect(second.getState().active?.slotIndex).toBe(1);
    expect(second.getState().settings.plankDurationSec).toBe(90);
  });

  it('עריכת תרגיל מהמאגר נשמרת כעריכה ושורדת פתיחה מחדש', async () => {
    const first = await openApp();
    first.patchExercise('flat-press', { lastWeightKg: 30, enabled: false });

    const second = await openApp();
    const exercise = second.getExercise('flat-press')!;
    expect(exercise.lastWeightKg).toBe(30);
    expect(exercise.enabled).toBe(false);
    expect(exercise.name).toBe('לחיצת חזה, שיפוע רגיל');
  });

  it('הוספה ועריכה של תרגיל משלי', async () => {
    const store = await openApp();
    const created = store.addExercise({
      name: 'כפיפות בטן',
      primaryMuscle: 'abs',
      secondaryMuscles: [],
      equipment: 'משקל גוף',
      kind: 'reps',
      enabled: true,
    });
    store.patchExercise(created.id, { name: 'כפיפות בטן על כדור' });
    expect(store.getExercise(created.id)!.name).toBe('כפיפות בטן על כדור');
  });

  it('selectExercises מחזיר אותו מערך כל עוד התרגילים לא השתנו', async () => {
    const store = await openApp();
    const before = store.selectExercises(store.getState());
    store.update((s) => ({ ...s, settings: { plankDurationSec: 45 } }));
    expect(store.selectExercises(store.getState())).toBe(before);
    store.patchExercise('squat', { lastWeightKg: 60 });
    expect(store.selectExercises(store.getState())).not.toBe(before);
  });

  it('מנויים מקבלים הודעה על שינוי', async () => {
    const store = await openApp();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.clearAll();
    unsubscribe();
    store.clearAll();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('ייצוא, מחיקה וייבוא מחזירים את אותה היסטוריה', async () => {
    const store = await openApp();
    store.update((s) => ({ ...s, sessions: [SESSION], settings: { plankDurationSec: 120 } }));
    store.patchExercise('squat', { lastWeightKg: 60 });
    const before = store.getState();

    const backup = store.exportBackup();
    store.clearAll();
    expect(store.getState().sessions).toEqual([]);
    expect(store.getExercise('squat')!.lastWeightKg).toBeUndefined();

    store.importBackup(backup);
    expect(store.getState()).toEqual(before);

    const reopened = await openApp();
    expect(reopened.getState()).toEqual(before);
  });

  it('ייבוא של קובץ לא תקין נדחה ולא משנה את הנתונים', async () => {
    const store = await openApp();
    store.update((s) => ({ ...s, sessions: [SESSION] }));

    expect(() => store.importBackup('לא json')).toThrow();
    expect(() => store.importBackup('{"foo":1}')).toThrow();
    expect(() => store.importBackup('{"app":"igym","version":99}')).toThrow();
    expect(() =>
      store.importBackup('{"app":"igym","version":1,"sessions":[{"id":1}]}'),
    ).toThrow();
    expect(store.getState().sessions).toEqual([SESSION]);
  });

  it('נתונים פגומים בדיסק לא מפילים את האפליקציה ונשמרים בצד', async () => {
    storage.setItem('igym.v1', '{פגום');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const store = await openApp();
    expect(store.getState().sessions).toEqual([]);
    expect(storage.getItem('igym.v1.corrupt')).toBe('{פגום');
  });
});
