import { finishWorkout, undoSet } from '../actions';
import { PLANS, totalSets } from '../data/plans';
import { formatMinutes } from '../format';
import { navigate } from '../router';
import { sessionMinutes } from '../rules';
import { selectExercises, useAppState } from '../store';
import type { ActiveWorkout, PlanId } from '../types';
import { setsDoneTotal } from '../workout';

const STRETCH_EXTRA: Record<PlanId, string> = {
  A: 'מתח עד כמה שאפשר',
  B: 'מקבילים עד כמה שאפשר',
};

export function FinishScreen({ active }: { active: ActiveWorkout }) {
  const exercises = useAppState(selectExercises);
  const { session } = active;
  const plan = PLANS[session.planId];
  const nameOf = (id: string) => exercises.find((exercise) => exercise.id === id)?.name ?? '';

  const skipped = session.slots.filter((entry) => entry.status === 'skipped');
  const partial = session.slots
    .map((entry, index) => ({ entry, sets: plan.slots[index].sets }))
    .filter(({ entry }) => entry.status === 'partial');

  const finish = () => {
    finishWorkout();
    navigate('/');
  };

  return (
    <>
      <header className="screen-header">
        <p className="label">{plan.name} הושלם</p>
        <h1 className="screen-header__title">מתיחות</h1>
        <p className="plan-muscles">ואז: {STRETCH_EXTRA[session.planId]}</p>
      </header>

      <section className="card" aria-label="סיכום האימון">
        <dl className="summary">
          <div className="summary__row">
            <dt>משך</dt>
            <dd>{formatMinutes(sessionMinutes(session))}</dd>
          </div>
          <div className="summary__row">
            <dt>סטים שבוצעו</dt>
            <dd>
              {setsDoneTotal(session)} מתוך {totalSets(plan)}
            </dd>
          </div>
          <div className="summary__row">
            <dt>תרגילים שדולגו</dt>
            <dd>{skipped.length === 0 ? 'אין' : skipped.map((e) => nameOf(e.exerciseId)).join(', ')}</dd>
          </div>
          {partial.length > 0 && (
            <div className="summary__row">
              <dt>בוצעו חלקית</dt>
              <dd>
                {partial
                  .map(({ entry, sets }) => `${nameOf(entry.exerciseId)} (${entry.setsDone} מתוך ${sets})`)
                  .join(', ')}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <div className="bottom-actions">
        <button type="button" className="btn-text center" onClick={undoSet}>
          חזרה לאימון
        </button>
        <button type="button" className="btn-primary" onClick={finish}>
          סיום
        </button>
      </div>
    </>
  );
}
