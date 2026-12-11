import type { MuscleGroup } from '../types';

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  legs: 'רגליים',
  triceps: 'יד אחורית',
  back: 'גב',
  chest: 'חזה',
  shoulders: 'כתפיים',
  biceps: 'יד קדמית',
  abs: 'בטן',
};

/** סדר התצוגה במאגר התרגילים */
export const MUSCLE_ORDER: MuscleGroup[] = [
  'legs',
  'triceps',
  'back',
  'chest',
  'shoulders',
  'biceps',
  'abs',
];
