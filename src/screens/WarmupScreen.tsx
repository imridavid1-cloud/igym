import { startWorkout } from '../actions';
import { BackIcon } from '../components/icons';
import { MUSCLE_LABELS } from '../data/muscles';
import { PLANS, planMuscles } from '../data/plans';
import { navigate } from '../router';
import { restConflicts } from '../rules';
import { selectExercises, useAppState } from '../store';
import type { PlanId } from '../types';

export function WarmupScreen({ planId }: { planId: PlanId }) {
  const sessions = useAppState((state) => state.sessions);
  const exercises = useAppState(selectExercises);
  const plan = PLANS[planId];
  const conflicts = restConflicts(planId, sessions, exercises, new Date());

  const start = () => {
    startWorkout(planId);
    navigate('/workout');
  };

  return (
    <>
      <div className="topbar">
        <a href="#/" className="icon-btn" aria-label="חזרה לבית">
          <BackIcon />
        </a>
      </div>
      <header className="screen-header">
        <p className="label">{plan.name}</p>
        <h1 className="screen-header__title">לפני שמתחילים</h1>
        <p className="plan-muscles">
          {planMuscles(plan)
            .map((muscle) => MUSCLE_LABELS[muscle])
            .join(' · ')}
        </p>
      </header>
      <section className="card">
        <p className="card__headline">ריצת חימום של ק״מ ומתיחות זריזות</p>
        <p className="muted">שעון האימון מתחיל כשלוחצים על הכפתור.</p>
      </section>
      {conflicts.length > 0 && (
        <p className="warning" role="alert">
          {conflicts.map((muscle) => MUSCLE_LABELS[muscle]).join(', ')} עבדו אתמול. מומלץ יום מנוחה,
          אבל אפשר להמשיך.
        </p>
      )}
      <div className="bottom-actions">
        <button type="button" className="btn-primary" onClick={start}>
          יצאנו לדרך
        </button>
      </div>
    </>
  );
}
