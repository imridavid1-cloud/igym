import { useSyncExternalStore } from 'react';
import { SEED_EXERCISES } from './data/exercises';
import type { ActiveWorkout, Exercise, Session, Settings } from './types';
import {
  isRecord,
  parseActive,
  parseExercise,
  parseExerciseFields,
  parseSession,
  parseSettings,
} from './validate';

/**
 * שכבת האחסון: כל הנתונים של המשתמש במפתח אחד ב-localStorage.
 * מאגר התרגילים עצמו מגיע מהקוד (SEED_EXERCISES); כאן נשמרות רק העריכות
 * של המשתמש, כך שעדכון של האפליקציה לא דורס אותן.
 * זה המודול היחיד שנוגע ב-localStorage.
 */
export const STORAGE_KEY = 'igym.v1';

/** גרסת מבנה הנתונים. כל שינוי במבנה מעלה אותה ומוסיף מיגרציה למטה. */
export const SCHEMA_VERSION = 1;

/** קובץ גיבוי גדול מזה נדחה בלי לנסות לפענח אותו */
const MAX_BACKUP_CHARS = 5_000_000;

export interface AppState {
  /** שדות שהמשתמש שינה בתרגילים מהמאגר, לפי מזהה תרגיל */
  exerciseOverrides: Record<string, Partial<Omit<Exercise, 'id'>>>;
  /** תרגילים שהמשתמש הוסיף */
  customExercises: Exercise[];
  /** אימונים שהסתיימו */
  sessions: Session[];
  /** אימון באמצע ביצוע, אם יש */
  active: ActiveWorkout | null;
  settings: Settings;
}

function emptyState(): AppState {
  return {
    exerciseOverrides: {},
    customExercises: [],
    sessions: [],
    active: null,
    settings: parseSettings(undefined),
  };
}

/**
 * מיגרציות: MIGRATIONS[n] ממיר נתונים מגרסה n לגרסה n+1.
 * כרגע יש רק גרסה 1, אז הרשימה ריקה.
 */
const MIGRATIONS: Record<number, (raw: Record<string, unknown>) => Record<string, unknown>> = {};

function migrate(raw: Record<string, unknown>): Record<string, unknown> {
  // נתונים שנשמרו לפני שנוסף schemaVersion הם גרסה 1 (בגיבוי השדה נקרא version)
  let version = raw.schemaVersion ?? raw.version ?? 1;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new Error('גרסת הנתונים אינה תקינה');
  }
  if (version > SCHEMA_VERSION) {
    throw new Error('הנתונים נוצרו בגרסה חדשה יותר של האפליקציה');
  }
  let current = raw;
  for (; version < SCHEMA_VERSION; version++) {
    current = MIGRATIONS[version](current);
  }
  return current;
}

/** בונה מצב תקין מנתונים שנקראו מהמכשיר או מקובץ גיבוי. זורק שגיאה אם המבנה שגוי. */
function parseState(input: unknown): AppState {
  if (!isRecord(input)) throw new Error('מבנה הנתונים אינו תקין');
  const raw = migrate(input);

  const overrides = raw.exerciseOverrides ?? {};
  if (!isRecord(overrides)) throw new Error('עריכות התרגילים אינן תקינות');
  const custom = raw.customExercises ?? [];
  if (!Array.isArray(custom)) throw new Error('רשימת התרגילים אינה תקינה');
  const sessions = raw.sessions ?? [];
  if (!Array.isArray(sessions)) throw new Error('היסטוריית האימונים אינה תקינה');

  return {
    exerciseOverrides: Object.fromEntries(
      Object.entries(overrides).map(([id, fields]) => [id, parseExerciseFields(fields)]),
    ),
    customExercises: custom.map(parseExercise),
    sessions: sessions.map(parseSession),
    active: parseActive(raw.active),
    settings: parseSettings(raw.settings),
  };
}

function load(): AppState {
  let text: string | null = null;
  try {
    text = localStorage.getItem(STORAGE_KEY);
    return text ? parseState(JSON.parse(text)) : emptyState();
  } catch (error) {
    // לא דורסים נתונים פגומים: שומרים עותק בצד כדי שאפשר יהיה לשחזר ידנית.
    console.error('טעינת הנתונים נכשלה', error);
    try {
      if (text) localStorage.setItem(`${STORAGE_KEY}.corrupt`, text);
    } catch {
      /* אין מה לעשות */
    }
    return emptyState();
  }
}

let state: AppState = load();
/** true כשהשמירה האחרונה למכשיר נכשלה (למשל אחסון מלא). המצב בזיכרון עדיין מעודכן. */
let saveFailed = false;
const listeners = new Set<() => void>();

function commit(next: AppState) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...state }));
    saveFailed = false;
  } catch (error) {
    console.error('שמירת הנתונים נכשלה', error);
    saveFailed = true;
  }
  listeners.forEach((listener) => listener());
}

export function getState(): AppState {
  return state;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** מעדכן את המצב ושומר אותו מיד */
export function update(updater: (current: AppState) => AppState) {
  commit(updater(state));
}

/**
 * hook לקריאת חלק מהמצב. ה-selector צריך להחזיר ערך יציב
 * (שדה מהמצב או תוצאה של selector עם זיכרון), לא אובייקט חדש בכל קריאה.
 */
export function useAppState<T>(selector: (current: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

export function useSaveFailed(): boolean {
  return useSyncExternalStore(subscribe, () => saveFailed);
}

/**
 * מבקש מהדפדפן לא למחוק את הנתונים כשהאחסון במכשיר מתמלא.
 * הדפדפן רשאי לסרב, והאפליקציה עובדת גם בלי זה.
 */
export function requestPersistentStorage() {
  try {
    void navigator.storage?.persist?.().catch(() => {});
  } catch {
    /* לא נתמך */
  }
}

// ---- תרגילים ----

let exercisesCache: { overrides: unknown; custom: unknown; result: Exercise[] } | null = null;

/** המאגר המלא: תרגילי הקוד עם עריכות המשתמש, ואחריהם תרגילים שהמשתמש הוסיף */
export function selectExercises(current: AppState): Exercise[] {
  if (
    exercisesCache &&
    exercisesCache.overrides === current.exerciseOverrides &&
    exercisesCache.custom === current.customExercises
  ) {
    return exercisesCache.result;
  }
  const result = [
    ...SEED_EXERCISES.map((exercise) => ({
      ...exercise,
      ...current.exerciseOverrides[exercise.id],
    })),
    ...current.customExercises,
  ];
  exercisesCache = {
    overrides: current.exerciseOverrides,
    custom: current.customExercises,
    result,
  };
  return result;
}

export function getExercise(id: string): Exercise | undefined {
  return selectExercises(state).find((exercise) => exercise.id === id);
}

const SEED_IDS = new Set(SEED_EXERCISES.map((exercise) => exercise.id));

/** עריכת תרגיל קיים: תרגיל מהמאגר נשמר כעריכה, תרגיל של המשתמש מתעדכן במקום */
export function patchExercise(id: string, patch: Partial<Omit<Exercise, 'id'>>) {
  update((current) => {
    if (SEED_IDS.has(id)) {
      return {
        ...current,
        exerciseOverrides: {
          ...current.exerciseOverrides,
          [id]: { ...current.exerciseOverrides[id], ...patch },
        },
      };
    }
    return {
      ...current,
      customExercises: current.customExercises.map((exercise) =>
        exercise.id === id ? { ...exercise, ...patch } : exercise,
      ),
    };
  });
}

/** האם התרגיל מופיע באימון כלשהו (בהיסטוריה או באימון הפעיל). תרגיל כזה אפשר רק להשבית. */
export function isExerciseUsed(id: string, current: AppState = state): boolean {
  const sessions = current.active ? [...current.sessions, current.active.session] : current.sessions;
  return sessions.some((session) => session.slots.some((entry) => entry.exerciseId === id));
}

/** מחיקה לצמיתות: רק תרגיל שהמשתמש הוסיף ושלא מופיע באף אימון. מחזיר האם נמחק. */
export function deleteCustomExercise(id: string): boolean {
  if (SEED_IDS.has(id) || isExerciseUsed(id)) return false;
  update((current) => ({
    ...current,
    customExercises: current.customExercises.filter((exercise) => exercise.id !== id),
  }));
  return true;
}

export function addExercise(exercise: Omit<Exercise, 'id'>): Exercise {
  const created: Exercise = { ...exercise, id: `custom-${crypto.randomUUID()}` };
  update((current) => ({
    ...current,
    customExercises: [...current.customExercises, created],
  }));
  return created;
}

// ---- גיבוי ----

export function exportBackup(): string {
  return JSON.stringify(
    {
      app: 'igym',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      ...state,
    },
    null,
    2,
  );
}

/** מחליף את כל הנתונים בתוכן קובץ גיבוי. זורק שגיאה (בעברית) אם הקובץ אינו תקין. */
export function importBackup(text: string) {
  if (text.length > MAX_BACKUP_CHARS) throw new Error('הקובץ גדול מדי');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('הקובץ אינו קובץ JSON תקין');
  }
  if (!isRecord(raw) || raw.app !== 'igym') {
    throw new Error('הקובץ אינו גיבוי של האפליקציה');
  }
  const imported = parseState(raw);
  // הנתונים הגיעו זה עתה מקובץ גיבוי, אז אין צורך להזכיר לגבות
  commit({
    ...imported,
    settings: { ...imported.settings, lastBackupAt: new Date().toISOString() },
  });
}

/** נקרא אחרי שקובץ הגיבוי נשמר או שותף בהצלחה */
export function recordBackup() {
  update((current) => ({
    ...current,
    settings: { ...current.settings, lastBackupAt: new Date().toISOString() },
  }));
}

/** מספר האימונים שהסתיימו מאז הגיבוי האחרון */
export function sessionsSinceBackup(current: AppState): number {
  const since = current.settings.lastBackupAt;
  return current.sessions.filter((session) => !since || session.startedAt > since).length;
}

export function hasUserData(current: AppState): boolean {
  return (
    current.sessions.length > 0 ||
    current.customExercises.length > 0 ||
    Object.keys(current.exerciseOverrides).length > 0
  );
}

export function clearAll() {
  commit(emptyState());
}
