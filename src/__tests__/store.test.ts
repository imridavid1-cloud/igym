import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '../types';
import { completeSet, createWorkout } from '../workout';

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  failWrites = false;
  setItem(key: string, value: string) {
    if (this.failWrites) throw new DOMException('full', 'QuotaExceededError');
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
    // אימון פעיל באמצע: תרגיל שני, אחרי סט אחד
    let active = createWorkout('B', new Date('2026-12-11T17:00:00'), 's2');
    for (let i = 0; i < 4; i++) active = completeSet(active, new Date());
    first.update((s) => ({
      ...s,
      sessions: [SESSION],
      active,
      settings: { plankDurationSec: 90 },
    }));

    const second = await openApp();
    expect(second.getState().sessions).toEqual([SESSION]);
    expect(second.getState().active).toEqual(active);
    expect(second.getState().active?.slotIndex).toBe(1);
    expect(second.getState().active?.session.slots[1].setsDone).toBe(1);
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

  it('ייבוא עם שדות פגומים בעומק המבנה נדחה', async () => {
    const store = await openApp();
    const backup = (patch: object) =>
      JSON.stringify({ app: 'igym', schemaVersion: 1, sessions: [SESSION], ...patch });

    expect(() => store.importBackup(backup({}))).not.toThrow();
    const badSlot = { ...SESSION, slots: [{ slotId: 'B1', exerciseId: 'pec-fly', setsDone: -1, status: 'done' }] };
    expect(() => store.importBackup(backup({ sessions: [badSlot] }))).toThrow();
    expect(() => store.importBackup(backup({ sessions: [{ ...SESSION, startedAt: 'אתמול' }] }))).toThrow();
    expect(() => store.importBackup(backup({ exerciseOverrides: { squat: { enabled: 'כן' } } }))).toThrow();
    expect(() => store.importBackup(backup({ customExercises: [{ id: 'c1', name: 'x', primaryMuscle: 'neck' }] }))).toThrow();
    expect(() => store.importBackup('x'.repeat(5_000_001))).toThrow('גדול מדי');
  });

  it('ייבוא מנקה שדות לא מוכרים וקישורי וידאו שאינם ליוטיוב', async () => {
    const store = await openApp();
    store.importBackup(
      JSON.stringify({
        app: 'igym',
        schemaVersion: 1,
        exerciseOverrides: {
          squat: { videoUrl: 'javascript:alert(1)', evil: true, lastWeightKg: 60 },
          deadlift: { videoUrl: 'https://youtu.be/abc' },
        },
      }),
    );
    expect(store.getState().exerciseOverrides.squat).toEqual({ lastWeightKg: 60 });
    expect(store.getExercise('deadlift')!.videoUrl).toBe('https://youtu.be/abc');
  });

  it('גרסת סכמה: נשמרת באחסון, גרסה חדשה מדי נדחית, נתונים ישנים בלי גרסה נטענים', async () => {
    const store = await openApp();
    store.update((s) => ({ ...s, sessions: [SESSION] }));
    expect(JSON.parse(storage.getItem('igym.v1')!).schemaVersion).toBe(1);
    expect(JSON.parse(store.exportBackup()).schemaVersion).toBe(1);
    expect(() =>
      store.importBackup(JSON.stringify({ app: 'igym', schemaVersion: 2, sessions: [] })),
    ).toThrow('גרסה חדשה');

    storage.setItem('igym.v1', JSON.stringify({ sessions: [SESSION] }));
    expect((await openApp()).getState().sessions).toEqual([SESSION]);
  });

  it('אימון פעיל שלא מתאים לתוכנית נזנח בלי לאבד את ההיסטוריה', async () => {
    storage.setItem(
      'igym.v1',
      JSON.stringify({
        schemaVersion: 1,
        sessions: [SESSION],
        active: { session: { ...SESSION, finishedAt: undefined }, slotIndex: 1 },
      }),
    );
    const store = await openApp();
    expect(store.getState().active).toBeNull();
    expect(store.getState().sessions).toEqual([SESSION]);
  });

  it('כשל בשמירה (אחסון מלא) לא מפיל את האפליקציה ומדווח', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const store = await openApp();
    storage.failWrites = true;
    expect(() => store.update((s) => ({ ...s, sessions: [SESSION] }))).not.toThrow();
    expect(store.getState().sessions).toEqual([SESSION]);
    storage.failWrites = false;
    store.update((s) => s);
    expect(JSON.parse(storage.getItem('igym.v1')!).sessions).toHaveLength(1);
  });

  it('נתונים פגומים בדיסק לא מפילים את האפליקציה ונשמרים בצד', async () => {
    storage.setItem('igym.v1', '{פגום');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const store = await openApp();
    expect(store.getState().sessions).toEqual([]);
    expect(storage.getItem('igym.v1.corrupt')).toBe('{פגום');
  });
});
