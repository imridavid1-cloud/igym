import { MUSCLE_LABELS } from '../data/muscles';
import { PLANS, planMuscles, totalSets } from '../data/plans';
import {
  formatDaysAgo,
  formatEstimate,
  formatExercises,
  formatMinutes,
  formatSets,
} from '../format';
import {
  addDays,
  dayKey,
  daysBetween,
  estimateMinutes,
  lastSession,
  sessionMinutes,
  suggestPlan,
} from '../rules';
import { selectExercises, sessionsSinceBackup, useAppState } from '../store';
import type { ActiveWorkout, Exercise, PlanId, Session } from '../types';

const dateFormat = new Intl.DateTimeFormat('he-IL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const WEEKDAYS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

function ResumeCard({ active }: { active: ActiveWorkout }) {
  const plan = PLANS[active.session.planId];
  const position = Math.min(active.slotIndex + 1, plan.slots.length);
  return (
    <section className="card">
      <p className="label">אימון באמצע</p>
      <div className="stack-6">
        <h2 className="plan-title">{plan.name}</h2>
        <p className="muted">
          תרגיל {position} מתוך {plan.slots.length}
        </p>
      </div>
      <a href="#/workout" className="btn-primary btn-primary--md">
        להמשיך את האימון
      </a>
    </section>
  );
}

function NextCard({ planId, sessions }: { planId: PlanId; sessions: Session[] }) {
  const plan = PLANS[planId];
  const other: PlanId = planId === 'A' ? 'B' : 'A';
  return (
    <section className="card">
      <p className="label">הבא בתור</p>
      <div className="stack-6">
        <h2 className="plan-title">{plan.name}</h2>
        <p className="plan-muscles">
          {planMuscles(plan)
            .map((muscle) => MUSCLE_LABELS[muscle])
            .join(' · ')}
        </p>
      </div>
      <p className="muted">
        {formatExercises(plan.slots.length)} · {formatSets(totalSets(plan))} ·{' '}
        {formatEstimate(estimateMinutes(plan, sessions))}
      </p>
      <a href={`#/start/${planId}`} className="btn-primary btn-primary--md">
        התחל {plan.name}
      </a>
      <a href={`#/start/${other}`} className="link-secondary">
        לעשות היום את {PLANS[other].name} במקום
      </a>
    </section>
  );
}

function LastCard({ session, exercises }: { session: Session; exercises: Exercise[] }) {
  const plan = PLANS[session.planId];
  const performed = session.slots.filter((entry) => entry.status !== 'skipped').length;
  const skipped = session.slots
    .filter((entry) => entry.status === 'skipped')
    .map((entry) => exercises.find((e) => e.id === entry.exerciseId)?.name ?? '');
  const details = [
    `${performed} מתוך ${formatExercises(plan.slots.length)}`,
    skipped.length === 0
      ? null
      : skipped.length <= 2
        ? `דילגת על ${skipped.join(', ')}`
        : `דילגת על ${formatExercises(skipped.length)}`,
    formatMinutes(sessionMinutes(session)),
  ].filter(Boolean);

  return (
    <section className="card card--compact">
      <p className="muted muted--sm">האימון האחרון</p>
      <p className="card__headline">
        {plan.name} · {formatDaysAgo(daysBetween(session.startedAt, new Date()))}
      </p>
      <p className="muted">{details.join(' · ')}</p>
    </section>
  );
}

function WeekStrip({ sessions, suggested }: { sessions: Session[]; suggested: PlanId | null }) {
  const today = new Date();
  const sunday = addDays(today, -today.getDay());
  const byDay = new Map<string, PlanId>();
  for (const session of [...sessions].sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
    byDay.set(dayKey(session.startedAt), session.planId);
  }
  const days = WEEKDAYS.map((label, index) => {
    const key = dayKey(addDays(sunday, index));
    return { label, done: byDay.get(key), isToday: key === dayKey(today) };
  });
  const count = days.filter((day) => day.done).length;

  return (
    <section className="stack-12" aria-label="האימונים השבוע">
      <p className="muted muted--sm">
        השבוע · {count === 0 ? 'עוד לא התאמנת' : count === 1 ? 'אימון אחד' : `${count} אימונים`}
      </p>
      <div className="week">
        {days.map((day) => {
          // ביום הנוכחי, לפני אימון, מוצג האימון המוצע כרמז
          const letter = day.done ?? (day.isToday ? suggested : null);
          const classes = ['week__cell'];
          if (day.done) classes.push('week__cell--done');
          if (day.isToday) classes.push('week__cell--today');
          return (
            <div key={day.label} className="week__day">
              <span className={day.isToday ? 'week__label week__label--today' : 'week__label'}>
                {day.label}
              </span>
              <span className={classes.join(' ')}>{letter}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function HomeScreen() {
  const sessions = useAppState((state) => state.sessions);
  const active = useAppState((state) => state.active);
  const exercises = useAppState(selectExercises);
  const suggested = suggestPlan(sessions);
  const last = lastSession(sessions);
  const unsaved = useAppState(sessionsSinceBackup);
  const trainedToday = sessions.some((s) => dayKey(s.startedAt) === dayKey(new Date()));

  return (
    <>
      <header className="screen-header">
        <p className="screen-header__eyebrow">{dateFormat.format(new Date())}</p>
        <h1 className="screen-header__title">האימון של היום</h1>
      </header>
      {active ? <ResumeCard active={active} /> : <NextCard planId={suggested} sessions={sessions} />}
      {last && <LastCard session={last} exercises={exercises} />}
      <WeekStrip sessions={sessions} suggested={active || trainedToday ? null : suggested} />
      {unsaved >= 10 && (
        <a href="#/history" className="reminder">
          {unsaved} אימונים עוד לא גובו. לייצוא גיבוי
        </a>
      )}
    </>
  );
}
