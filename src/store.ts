import { useSyncExternalStore } from 'react';
import { SEED_EXERCISES } from './data/exercises';
import type { ActiveWorkout, Exercise, Session, Settings } from './types';

/**
 * שכבת האחסון: כל הנתונים של המשתמש במפתח אחד ב-localStorage.
 * מאגר התרגילים עצמו מגיע מהקוד (SEED_EXERCISES); כאן נשמרות רק העריכות
 * של המשתמש, כך שעדכון של האפליקציה לא דורס אותן.
 */
export const STORAGE_KEY = 'igym.v1';
const BACKUP_VERSION = 1;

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

export interface Backup extends AppState {
  app: 'igym';
  version: number;
  exportedAt: string;
}

function emptyState(): AppState {
  return {
    exerciseOverrides: {},
    customExercises: [],
    sessions: [],
    active: null,
    settings: { plankDurationSec: 60 },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** בונה מצב תקין מנתונים שנקראו מהדיסק או מקובץ גיבוי. זורק שגיאה אם המבנה שגוי. */
function parseState(raw: unknown): AppState {
  if (!isRecord(raw)) throw new Error('מבנה הנתונים אינו תקין');
  const base = emptyState();
  const { exerciseOverrides, customExercises, sessions, active, settings } = raw;

  if (exerciseOverrides !== undefined && !isRecord(exerciseOverrides)) {
    throw new Error('עריכות התרגילים אינן תקינות');
  }
  if (customExercises !== undefined && !Array.isArray(customExercises)) {
    throw new Error('רשימת התרגילים אינה תקינה');
  }
  if (sessions !== undefined && !Array.isArray(sessions)) {
    throw new Error('היסטוריית האימונים אינה תקינה');
  }
  for (const session of (sessions as unknown[] | undefined) ?? []) {
    if (
      !isRecord(session) ||
      typeof session.id !== 'string' ||
      (session.planId !== 'A' && session.planId !== 'B') ||
      typeof session.startedAt !== 'string' ||
      !Array.isArray(session.slots)
    ) {
      throw new Error('אחד האימונים בהיסטוריה אינו תקין');
    }
  }
  if (active !== undefined && active !== null && !isRecord(active)) {
    throw new Error('האימון הפעיל אינו תקין');
  }

  const plank = isRecord(settings) ? settings.plankDurationSec : undefined;

  return {
    exerciseOverrides: (exerciseOverrides as AppState['exerciseOverrides']) ?? base.exerciseOverrides,
    customExercises: (customExercises as Exercise[]) ?? base.customExercises,
    sessions: (sessions as Session[]) ?? base.sessions,
    active: (active as ActiveWorkout | null) ?? null,
    settings: {
      plankDurationSec:
        typeof plank === 'number' && plank > 0 ? plank : base.settings.plankDurationSec,
    },
  };
}

function load(): AppState {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text ? parseState(JSON.parse(text)) : emptyState();
  } catch (error) {
    // לא דורסים נתונים פגומים: שומרים עותק בצד כדי שאפשר יהיה לשחזר ידנית.
    console.error('טעינת הנתונים נכשלה', error);
    try {
      const text = localStorage.getItem(STORAGE_KEY);
      if (text) localStorage.setItem(`${STORAGE_KEY}.corrupt`, text);
    } catch {
      /* אין מה לעשות */
    }
    return emptyState();
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();

function commit(next: AppState) {
  state = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
  const backup: Backup = {
    app: 'igym',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    ...state,
  };
  return JSON.stringify(backup, null, 2);
}

/** מחליף את כל הנתונים בתוכן קובץ גיבוי. זורק שגיאה (בעברית) אם הקובץ אינו תקין. */
export function importBackup(text: string) {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('הקובץ אינו קובץ JSON תקין');
  }
  if (!isRecord(raw) || raw.app !== 'igym') {
    throw new Error('הקובץ אינו גיבוי של האפליקציה');
  }
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION) {
    throw new Error('הגיבוי נוצר בגרסה חדשה יותר של האפליקציה');
  }
  commit(parseState(raw));
}

export function clearAll() {
  commit(emptyState());
}
