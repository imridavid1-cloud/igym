export type MuscleGroup = 'legs' | 'triceps' | 'back' | 'chest' | 'shoulders' | 'biceps' | 'abs';

export type PlanId = 'A' | 'B';

export interface Exercise {
  id: string;
  name: string; // בעברית
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: string; // מכונה, משקולות חופשיות, כבלים, משקל גוף
  image?: string; // נתיב מקומי
  videoUrl?: string; // קישור יוטיוב
  tips?: string[]; // דגשי ביצוע, שורה לכל דגש
  kind: 'reps' | 'timed'; // timed = בטן סטטי
  enabled: boolean; // אפשר להשבית תרגיל בלי למחוק
  lastWeightKg?: number; // אופציונלי, לא בולט
}

/** "משבצת" בתוכנית אימון */
export interface Slot {
  id: string;
  muscle: MuscleGroup;
  sets: number;
  reps?: string; // למשל "8–10"
  durationSec?: number; // לתרגילי זמן
  defaultExerciseId: string;
  alternativeIds: string[]; // חלופות לכפתור "החלף" ולגיוון עתידי
}

export interface WorkoutPlan {
  id: PlanId;
  name: string;
  slots: Slot[];
}

export interface SessionSlot {
  slotId: string;
  exerciseId: string; // התרגיל שבוצע בפועל (אחרי החלפה)
  setsDone: number;
  status: 'done' | 'skipped' | 'partial';
}

export interface Session {
  id: string;
  planId: PlanId;
  startedAt: string; // ISO
  finishedAt?: string;
  slots: SessionSlot[];
}

/** אימון באמצע ביצוע. נשמר אחרי כל לחיצה כדי שלא יאבד בסגירת האפליקציה. */
export interface ActiveWorkout {
  session: Session;
  slotIndex: number; // המשבצת הנוכחית בתוכנית
}

export interface Settings {
  plankDurationSec: number; // המשך האחרון שנבחר לבטן סטטי
  lastBackupAt?: string; // מתי יוצא או יובא גיבוי לאחרונה (ISO)
}
