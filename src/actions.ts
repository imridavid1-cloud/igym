import { selectExercises, update } from './store';
import type { ActiveWorkout, PlanId } from './types';
import * as workout from './workout';

/** פעולות המשתמש באימון. כל פעולה נשמרת מיד, כך שסגירת האפליקציה לא מאבדת אותה. */

function mutateActive(change: (active: ActiveWorkout) => ActiveWorkout) {
  update((state) => (state.active ? { ...state, active: change(state.active) } : state));
}

export function startWorkout(planId: PlanId) {
  update((state) => {
    const enabled = new Set(
      selectExercises(state)
        .filter((exercise) => exercise.enabled)
        .map((exercise) => exercise.id),
    );
    return {
      ...state,
      active: workout.createWorkout(planId, new Date(), crypto.randomUUID(), (id) =>
        enabled.has(id),
      ),
    };
  });
}

export function completeSet() {
  mutateActive((active) => workout.completeSet(active, new Date()));
}

export function skipSlot() {
  mutateActive((active) => workout.skipSlot(active, new Date()));
}

export function swapExercise(exerciseId: string) {
  mutateActive((active) => workout.swapExercise(active, exerciseId));
}

export function setPlankDuration(seconds: number) {
  update((state) => ({ ...state, settings: { ...state.settings, plankDurationSec: seconds } }));
}

export function undoSet() {
  mutateActive(workout.undoSet);
}

export function endWorkoutEarly() {
  mutateActive((active) => workout.endEarly(active, new Date()));
}

/** "סיום": שומר את האימון בהיסטוריה */
export function finishWorkout() {
  update((state) =>
    state.active
      ? {
          ...state,
          sessions: [...state.sessions, workout.toFinishedSession(state.active, new Date())],
          active: null,
        }
      : state,
  );
}

/** ביטול האימון הפעיל בלי לשמור אותו */
export function discardWorkout() {
  update((state) => ({ ...state, active: null }));
}
