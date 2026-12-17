import { PLANS } from './data/plans';
import type {
  ActiveWorkout,
  Exercise,
  MuscleGroup,
  PlanId,
  Session,
  SessionSlot,
  Settings,
} from './types';

/**
 * ולידציה של נתונים שמגיעים מבחוץ: מהאחסון במכשיר או מקובץ גיבוי.
 * כל פונקציה מחזירה אובייקט חדש עם השדות המוכרים בלבד, או זורקת שגיאה בעברית.
 */

const MUSCLES: readonly string[] = ['legs', 'triceps', 'back', 'chest', 'shoulders', 'biceps', 'abs'];
const STATUSES: readonly string[] = ['done', 'skipped', 'partial'];
const VIDEO_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isString = (v: unknown): v is string => typeof v === 'string';
const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean';
const isMuscle = (v: unknown): v is MuscleGroup => isString(v) && MUSCLES.includes(v);
const isMuscleList = (v: unknown): v is MuscleGroup[] => Array.isArray(v) && v.every(isMuscle);
const isStringList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isString);
const isKind = (v: unknown): v is Exercise['kind'] => v === 'reps' || v === 'timed';
const isWeight = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1000;
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const isDate = (v: unknown): v is string => isString(v) && !Number.isNaN(Date.parse(v));

/** קישור לסרטון: רק https ורק ביוטיוב */
export function isAllowedVideoUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && VIDEO_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}

/** תמונה: רק נתיב מקומי בתוך האפליקציה או תמונה מוטמעת, לא כתובת חיצונית */
export function isAllowedImage(value: string): boolean {
  if (value.startsWith('data:image/')) return true;
  return !/^[a-z][a-z0-9+.-]*:/i.test(value) && !value.startsWith('//');
}

function optional<T>(value: unknown, check: (v: unknown) => v is T, what: string): T | undefined {
  if (value === undefined || value === null) return undefined;
  if (!check(value)) throw new Error(`${what} אינו תקין`);
  return value;
}

function required<T>(value: unknown, check: (v: unknown) => v is T, what: string): T {
  const result = optional(value, check, what);
  if (result === undefined) throw new Error(`${what} חסר`);
  return result;
}

function withoutUndefined<T extends object>(object: T): T {
  return Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined)) as T;
}

/** השדות של תרגיל שמותר לערוך. שדות לא מוכרים נזרקים. */
export function parseExerciseFields(raw: unknown): Partial<Omit<Exercise, 'id'>> {
  if (!isRecord(raw)) throw new Error('תרגיל אינו תקין');
  const videoUrl = optional(raw.videoUrl, isString, 'קישור לסרטון');
  const image = optional(raw.image, isString, 'תמונה');
  return withoutUndefined({
    name: optional(raw.name, isString, 'שם תרגיל'),
    primaryMuscle: optional(raw.primaryMuscle, isMuscle, 'קבוצת שריר'),
    secondaryMuscles: optional(raw.secondaryMuscles, isMuscleList, 'שרירים משניים'),
    equipment: optional(raw.equipment, isString, 'ציוד'),
    // תמונה חיצונית או קישור שאינו ליוטיוב נזרקים בשקט ולא מכשילים את כל הטעינה
    image: image !== undefined && isAllowedImage(image) ? image : undefined,
    // מחרוזת ריקה = הוסר במפורש על ידי המשתמש, וגוברת על הערך שבמאגר
    videoUrl:
      videoUrl !== undefined && (videoUrl === '' || isAllowedVideoUrl(videoUrl))
        ? videoUrl
        : undefined,
    tips: optional(raw.tips, isStringList, 'דגשי ביצוע'),
    kind: optional(raw.kind, isKind, 'סוג תרגיל'),
    enabled: optional(raw.enabled, isBoolean, 'מצב תרגיל'),
    lastWeightKg: optional(raw.lastWeightKg, isWeight, 'משקל'),
  });
}

export function parseExercise(raw: unknown): Exercise {
  if (!isRecord(raw)) throw new Error('תרגיל אינו תקין');
  const fields = parseExerciseFields(raw);
  return {
    ...fields,
    id: required(raw.id, isString, 'מזהה תרגיל'),
    name: required(fields.name, isString, 'שם תרגיל'),
    primaryMuscle: required(fields.primaryMuscle, isMuscle, 'קבוצת שריר'),
    secondaryMuscles: fields.secondaryMuscles ?? [],
    equipment: fields.equipment ?? '',
    kind: fields.kind ?? 'reps',
    enabled: fields.enabled ?? true,
  };
}

function parseSessionSlot(raw: unknown): SessionSlot {
  if (!isRecord(raw)) throw new Error('תרגיל באימון אינו תקין');
  return {
    slotId: required(raw.slotId, isString, 'מזהה משבצת'),
    exerciseId: required(raw.exerciseId, isString, 'מזהה תרגיל'),
    setsDone: required(raw.setsDone, isCount, 'מספר סטים'),
    status: required(
      raw.status,
      (v): v is SessionSlot['status'] => isString(v) && STATUSES.includes(v),
      'מצב תרגיל',
    ),
  };
}

export function parseSession(raw: unknown): Session {
  if (!isRecord(raw)) throw new Error('אימון אינו תקין');
  if (!Array.isArray(raw.slots)) throw new Error('רשימת התרגילים באימון אינה תקינה');
  return withoutUndefined({
    id: required(raw.id, isString, 'מזהה אימון'),
    planId: required(raw.planId, (v): v is PlanId => v === 'A' || v === 'B', 'סוג אימון'),
    startedAt: required(raw.startedAt, isDate, 'שעת התחלה'),
    finishedAt: optional(raw.finishedAt, isDate, 'שעת סיום'),
    slots: raw.slots.map(parseSessionSlot),
  });
}

/**
 * אימון פעיל. אם הוא כבר לא מתאים לתוכנית (למשל התוכנית השתנתה בעדכון),
 * מוותרים עליו ולא מכשילים את כל הטעינה.
 */
export function parseActive(raw: unknown): ActiveWorkout | null {
  if (raw === undefined || raw === null) return null;
  if (!isRecord(raw)) throw new Error('האימון הפעיל אינו תקין');
  const session = parseSession(raw.session);
  const slotIndex = required(raw.slotIndex, isCount, 'מיקום באימון');
  const slots = PLANS[session.planId].slots;
  const matchesPlan =
    session.slots.length === slots.length &&
    session.slots.every((entry, index) => entry.slotId === slots[index].id) &&
    slotIndex <= slots.length;
  return matchesPlan ? { session, slotIndex } : null;
}

export function parseSettings(raw: unknown): Settings {
  const plank = isRecord(raw) ? raw.plankDurationSec : undefined;
  const lastBackupAt = isRecord(raw) && isDate(raw.lastBackupAt) ? raw.lastBackupAt : undefined;
  return withoutUndefined({
    plankDurationSec: typeof plank === 'number' && plank > 0 && plank <= 600 ? plank : 60,
    lastBackupAt,
  });
}
