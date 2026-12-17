import { swapExercise } from '../actions';
import { ExerciseThumb } from '../components/ExerciseThumb';
import { BackIcon } from '../components/icons';
import { MUSCLE_LABELS } from '../data/muscles';
import { PLANS } from '../data/plans';
import { formatDaysAgo, formatSlotTarget } from '../format';
import { navigate } from '../router';
import { daysBetween, lastPerformedAt } from '../rules';
import { selectExercises, useAppState } from '../store';
import type { ActiveWorkout, Exercise } from '../types';

export function SwapScreen({ active }: { active: ActiveWorkout }) {
  const exercises = useAppState(selectExercises);
  const sessions = useAppState((state) => state.sessions);

  const slot = PLANS[active.session.planId].slots[active.slotIndex];
  const currentId = active.session.slots[active.slotIndex].exerciseId;
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const current = byId.get(currentId);

  // ברירת המחדל של המשבצת והחלופות שלה, בלי התרגיל הנוכחי ובלי תרגילים מושבתים
  // ואחריהם תרגילים שהמשתמש הוסיף לאותו שריר ומאותו סוג
  const kind = slot.durationSec ? 'timed' : 'reps';
  const slotIds = [slot.defaultExerciseId, ...slot.alternativeIds];
  const customIds = exercises
    .filter(
      (exercise) =>
        exercise.id.startsWith('custom-') &&
        exercise.primaryMuscle === slot.muscle &&
        exercise.kind === kind,
    )
    .map((exercise) => exercise.id);
  const options = [...new Set([...slotIds, ...customIds])]
    .filter((id) => id !== currentId)
    .map((id) => byId.get(id))
    .filter((exercise): exercise is Exercise => exercise !== undefined && exercise.enabled);

  const choose = (exerciseId: string) => {
    swapExercise(exerciseId);
    navigate('/workout');
  };

  const lastDone = (exerciseId: string) => {
    const at = lastPerformedAt(exerciseId, sessions);
    return at ? formatDaysAgo(daysBetween(at, new Date())) : 'לא בוצע אף פעם';
  };

  return (
    <>
      <div className="topbar">
        <a href="#/workout" className="icon-btn" aria-label="חזרה לאימון">
          <BackIcon />
        </a>
        <h1 className="topbar__heading">החלפת תרגיל</h1>
      </div>
      <div className="with-thumb">
        <ExerciseThumb exercise={current} />
        <div className="stack-4">
          <p className="muted muted--sm">במקום</p>
          <p className="swap-current">
            {current?.name ?? 'תרגיל לא ידוע'} · {formatSlotTarget(slot)}
          </p>
        </div>
      </div>
      <p className="label">חלופות ל{MUSCLE_LABELS[slot.muscle]}</p>
      {options.length === 0 ? (
        <p className="muted">אין חלופות זמינות למשבצת הזאת.</p>
      ) : (
        <ul className="list">
          {options.map((exercise) => (
            <li key={exercise.id}>
              <button type="button" className="swap-item" onClick={() => choose(exercise.id)}>
                <ExerciseThumb exercise={exercise} />
                <span className="stack-4">
                  <span className="list__title">{exercise.name}</span>
                  <span className="muted muted--sm">
                    {exercise.equipment} · {lastDone(exercise.id)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="muted muted--sm center swap-note">
        ההחלפה חלה על האימון הזה בלבד.
        <br />
        הסטים והחזרות נשארים כמו בתוכנית.
      </p>
    </>
  );
}
