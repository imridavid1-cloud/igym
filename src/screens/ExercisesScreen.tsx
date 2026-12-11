import { MUSCLE_LABELS, MUSCLE_ORDER } from '../data/muscles';
import { selectExercises, useAppState } from '../store';

export function ExercisesScreen() {
  const exercises = useAppState(selectExercises);

  return (
    <>
      <header className="screen-header">
        <h1 className="screen-header__title">תרגילים</h1>
      </header>
      {MUSCLE_ORDER.map((muscle) => {
        const group = exercises.filter((exercise) => exercise.primaryMuscle === muscle);
        if (group.length === 0) return null;
        return (
          <section key={muscle} className="group" aria-labelledby={`muscle-${muscle}`}>
            <h2 id={`muscle-${muscle}`} className="label">
              {MUSCLE_LABELS[muscle]} · <span className="ltr">{group.length}</span>
            </h2>
            <ul className="list">
              {group.map((exercise) => (
                <li
                  key={exercise.id}
                  className={exercise.enabled ? 'list__item' : 'list__item list__item--disabled'}
                >
                  <span className="list__title">{exercise.name}</span>
                  <span className="muted">
                    {exercise.equipment}
                    {exercise.enabled ? '' : ' · מושבת'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
