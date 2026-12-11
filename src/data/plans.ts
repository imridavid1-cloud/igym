import type { MuscleGroup, PlanId, Slot, WorkoutPlan } from '../types';

function reps(
  id: string,
  muscle: MuscleGroup,
  sets: number,
  repsText: string,
  defaultExerciseId: string,
  alternativeIds: string[],
): Slot {
  return { id, muscle, sets, reps: repsText, defaultExerciseId, alternativeIds };
}

function plankSlot(id: string): Slot {
  return {
    id,
    muscle: 'abs',
    sets: 3,
    durationSec: 60,
    defaultExerciseId: 'plank',
    alternativeIds: ['side-plank', 'hollow-hold'],
  };
}

const PLAN_A: WorkoutPlan = {
  id: 'A',
  name: 'אימון A',
  slots: [
    reps('A1', 'legs', 2, '10–12', 'squat', ['leg-press', 'goblet-squat', 'hack-squat']),
    reps('A2', 'legs', 2, '6–8', 'deep-squat', ['goblet-squat', 'bulgarian-split-squat', 'leg-press']),
    reps('A3', 'legs', 4, '8', 'deadlift', ['romanian-deadlift', 'leg-curl']),
    reps('A4', 'legs', 3, '8', 'forward-lunge', ['reverse-lunge', 'walking-lunge', 'bulgarian-split-squat']),
    reps('A5', 'triceps', 4, '12', 'triceps-pushdown', ['rope-pushdown', 'bench-dips', 'triceps-kickback']),
    reps('A6', 'triceps', 3, '8', 'french-press', ['overhead-triceps-extension', 'close-grip-bench-press', 'bench-dips']),
    reps('A7', 'back', 4, '12', 'lat-pulldown', ['pull-up', 'close-grip-pulldown', 'straight-arm-pulldown']),
    reps('A8', 'back', 3, '10', 'machine-row', ['seated-cable-row', 't-bar-row', 'barbell-row']),
    reps('A9', 'back', 3, '10', 'dumbbell-row', ['barbell-row', 'seated-cable-row', 't-bar-row']),
    plankSlot('A10'),
  ],
};

const PLAN_B: WorkoutPlan = {
  id: 'B',
  name: 'אימון B',
  slots: [
    reps('B1', 'chest', 3, '12–15', 'pec-fly', ['dumbbell-fly', 'cable-crossover']),
    reps('B2', 'chest', 3, '8–10', 'decline-press', ['decline-dumbbell-press', 'chest-dips', 'machine-chest-press']),
    reps('B3', 'chest', 3, '8–10', 'flat-press', ['machine-chest-press', 'dumbbell-bench-press', 'cable-crossover', 'push-up']),
    reps('B4', 'chest', 3, '8–10', 'incline-press', ['incline-dumbbell-press', 'decline-push-up', 'machine-chest-press']),
    reps('B5', 'shoulders', 3, '12–15', 'shoulder-press', ['machine-shoulder-press', 'arnold-press']),
    reps('B6', 'shoulders', 3, '10–12', 'lateral-raise', ['cable-lateral-raise', 'front-raise', 'upright-row']),
    reps('B7', 'biceps', 4, '10', 'dumbbell-curl', ['barbell-curl', 'cable-curl', 'preacher-curl', 'concentration-curl']),
    reps('B8', 'biceps', 3, '12', 'hammer-curl', ['rope-hammer-curl', 'incline-dumbbell-curl', 'concentration-curl']),
    plankSlot('B9'),
  ],
};

export const PLANS: Record<PlanId, WorkoutPlan> = { A: PLAN_A, B: PLAN_B };

export function totalSets(plan: WorkoutPlan): number {
  return plan.slots.reduce((sum, slot) => sum + slot.sets, 0);
}

/** קבוצות השריר של התוכנית, לפי סדר ההופעה, בלי כפילויות */
export function planMuscles(plan: WorkoutPlan): MuscleGroup[] {
  return [...new Set(plan.slots.map((slot) => slot.muscle))];
}
