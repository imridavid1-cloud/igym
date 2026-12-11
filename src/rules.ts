import { PLANS, planMuscles, totalSets } from './data/plans';
import type { Exercise, MuscleGroup, PlanId, Session, WorkoutPlan } from './types';

/** מפתח יום לפי אזור הזמן של המכשיר, למשל "2026-12-11" */
export function dayKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** מספר ימי לוח בין שני תאריכים (0 = אותו יום) */
export function daysBetween(from: Date | string, to: Date): number {
  const a = new Date(from);
  const start = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime();
  return Math.round((end - start) / 86_400_000);
}

/** האימון האחרון לפי שעת ההתחלה */
export function lastSession(sessions: Session[]): Session | undefined {
  return sessions.reduce<Session | undefined>(
    (latest, session) => (!latest || session.startedAt > latest.startedAt ? session : latest),
    undefined,
  );
}

/** האימון המוצע: ההפך מהאחרון שבוצע. בלי היסטוריה מציעים A. */
export function suggestPlan(sessions: Session[]): PlanId {
  return lastSession(sessions)?.planId === 'A' ? 'B' : 'A';
}

/**
 * כלל המנוחה: קבוצות שריר ראשיות של התוכנית שעבדו אתמול.
 * בטן פטורה מהכלל, ושרירים משניים לא נבדקים בגרסה הזאת.
 */
export function restConflicts(
  planId: PlanId,
  sessions: Session[],
  exercises: Exercise[],
  now: Date,
): MuscleGroup[] {
  const yesterday = dayKey(addDays(now, -1));
  const worked = new Set<MuscleGroup>();
  for (const session of sessions) {
    if (dayKey(session.startedAt) !== yesterday) continue;
    const plan = PLANS[session.planId];
    session.slots.forEach((entry, index) => {
      if (entry.setsDone === 0) return;
      const exercise = exercises.find((e) => e.id === entry.exerciseId);
      worked.add(exercise?.primaryMuscle ?? plan.slots[index].muscle);
    });
  }
  return planMuscles(PLANS[planId]).filter((muscle) => muscle !== 'abs' && worked.has(muscle));
}

/** שעת ההתחלה של האימון האחרון שבו התרגיל בוצע בפועל (לפחות סט אחד) */
export function lastPerformedAt(exerciseId: string, sessions: Session[]): string | undefined {
  let latest: string | undefined;
  for (const session of sessions) {
    const performed = session.slots.some(
      (entry) => entry.exerciseId === exerciseId && entry.setsDone > 0,
    );
    if (performed && (!latest || session.startedAt > latest)) latest = session.startedAt;
  }
  return latest;
}

export function sessionMinutes(session: Session): number {
  if (!session.finishedAt) return 0;
  const ms = new Date(session.finishedAt).getTime() - new Date(session.startedAt).getTime();
  return Math.max(1, Math.round(ms / 60_000));
}

/**
 * משך משוער בדקות: ממוצע שלושת האימונים האחרונים בתוכנית, או שתי דקות לסט.
 * אימון שבוצעו בו פחות מ-80% מהסטים (למשל נקטע באמצע) לא נכנס לממוצע.
 */
export function estimateMinutes(plan: WorkoutPlan, sessions: Session[]): number {
  const enoughSets = totalSets(plan) * 0.8;
  const recent = sessions
    .filter(
      (session) =>
        session.planId === plan.id &&
        session.finishedAt &&
        session.slots.reduce((sum, entry) => sum + entry.setsDone, 0) >= enoughSets,
    )
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, 3);
  if (recent.length === 0) return totalSets(plan) * 2;
  return Math.round(recent.reduce((sum, s) => sum + sessionMinutes(s), 0) / recent.length);
}
