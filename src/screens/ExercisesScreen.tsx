import { MUSCLE_LABELS, MUSCLE_ORDER } from '../data/muscles';
import { selectExercises, useAppState } from '../store';

export function ExercisesScreen() {
  const exercises = useAppState(selectExercises);

  return (
    <>
      <header className="row-spread">
        <h1 className="screen-header__title">תרגילים</h1>
        <a href="#/exercises/new" className="btn-outline btn-outline--accent">
          הוספה
        </a>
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
                <li key={exercise.id}>
                  <a
                    href={`#/exercises/edit/${exercise.id}`}
                    className={exercise.enabled ? 'swap-item' : 'swap-item swap-item--disabled'}
                  >
                    {exercise.image ? (
                      <img className="swap-item__thumb" src={exercise.image} alt="" />
                    ) : (
                      <span className="swap-item__thumb" />
                    )}
                    <span className="stack-4">
                      <span className="list__title">{exercise.name}</span>
                      <span className="muted muted--sm">
                        {exercise.equipment}
                        {exercise.enabled ? '' : ' · מושבת'}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
