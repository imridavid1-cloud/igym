import { PLANS } from './data/plans';
import type { ActiveWorkout, PlanId, Session, SessionSlot } from './types';

/**
 * לוגיקת האימון הפעיל. פונקציות טהורות: מקבלות אימון ומחזירות אימון חדש.
 * session.slots מכיל רשומה לכל משבצת בתוכנית, לפי הסדר.
 * slotIndex שווה למספר המשבצות כשהאימון הגיע למסך הסיום.
 */

function statusFor(setsDone: number, sets: number): SessionSlot['status'] {
  if (setsDone >= sets) return 'done';
  return setsDone > 0 ? 'partial' : 'skipped';
}

function withSlot(active: ActiveWorkout, index: number, setsDone: number): Session {
  const sets = PLANS[active.session.planId].slots[index].sets;
  return {
    ...active.session,
    slots: active.session.slots.map((entry, i) =>
      i === index ? { ...entry, setsDone, status: statusFor(setsDone, sets) } : entry,
    ),
  };
}

/** מעבר למשבצת הבאה. אחרי המשבצת האחרונה נרשמת שעת הסיום. */
function advance(session: Session, fromIndex: number, now: Date): ActiveWorkout {
  const slotIndex = fromIndex + 1;
  const finished = slotIndex >= session.slots.length;
  return {
    session: finished ? { ...session, finishedAt: now.toISOString() } : session,
    slotIndex,
  };
}

/**
 * אימון חדש. אם תרגיל ברירת המחדל של משבצת מושבת, נבחרת החלופה הפעילה הראשונה.
 */
export function createWorkout(
  planId: PlanId,
  now: Date,
  id: string,
  isEnabled: (exerciseId: string) => boolean = () => true,
): ActiveWorkout {
  return {
    session: {
      id,
      planId,
      startedAt: now.toISOString(),
      slots: PLANS[planId].slots.map((slot) => ({
        slotId: slot.id,
        exerciseId:
          [slot.defaultExerciseId, ...slot.alternativeIds].find(isEnabled) ?? slot.defaultExerciseId,
        setsDone: 0,
        status: 'skipped',
      })),
    },
    slotIndex: 0,
  };
}

export function isFinished(active: ActiveWorkout): boolean {
  return active.slotIndex >= active.session.slots.length;
}

/** "הבא": מסמן את הסט הנוכחי כבוצע ועובר לסט הבא או לתרגיל הבא */
export function completeSet(active: ActiveWorkout, now: Date): ActiveWorkout {
  if (isFinished(active)) return active;
  const index = active.slotIndex;
  const sets = PLANS[active.session.planId].slots[index].sets;
  const setsDone = active.session.slots[index].setsDone + 1;
  const session = withSlot(active, index, setsDone);
  return setsDone >= sets ? advance(session, index, now) : { session, slotIndex: index };
}

/** "דלג על התרגיל": המשבצת נשארת skipped, או partial אם כבר בוצעו בה סטים */
export function skipSlot(active: ActiveWorkout, now: Date): ActiveWorkout {
  if (isFinished(active)) return active;
  return advance(active.session, active.slotIndex, now);
}

export function canUndo(active: ActiveWorkout): boolean {
  return active.slotIndex > 0 || active.session.slots[0].setsDone > 0;
}

/** "חזרה סט אחד": מבטל את הלחיצה האחרונה על "הבא" או על "דלג" */
export function undoSet(active: ActiveWorkout): ActiveWorkout {
  if (!canUndo(active)) return active;
  const reopened: ActiveWorkout = {
    ...active,
    session: { ...active.session, finishedAt: undefined },
  };

  const current = isFinished(active) ? undefined : active.session.slots[active.slotIndex];
  if (current && current.setsDone > 0) {
    return {
      session: withSlot(reopened, active.slotIndex, current.setsDone - 1),
      slotIndex: active.slotIndex,
    };
  }

  // חוזרים למשבצת הקודמת. אם היא הושלמה, מבטלים את הסט האחרון שלה;
  // אם דילגו עליה, רק חוזרים אליה.
  const index = active.slotIndex - 1;
  const previous = active.session.slots[index];
  const session =
    previous.status === 'done' ? withSlot(reopened, index, previous.setsDone - 1) : reopened.session;
  return { session, slotIndex: index };
}

/** סיום מוקדם: מדלג על כל מה שנשאר ועובר למסך הסיום */
export function endEarly(active: ActiveWorkout, now: Date): ActiveWorkout {
  if (isFinished(active)) return active;
  return advance(active.session, active.session.slots.length - 1, now);
}

/** "החלף תרגיל": משנה את התרגיל במשבצת הנוכחית, באימון הזה בלבד. הסטים שבוצעו נשארים. */
export function swapExercise(active: ActiveWorkout, exerciseId: string): ActiveWorkout {
  if (isFinished(active)) return active;
  return {
    ...active,
    session: {
      ...active.session,
      slots: active.session.slots.map((entry, index) =>
        index === active.slotIndex ? { ...entry, exerciseId } : entry,
      ),
    },
  };
}

export function setsDoneTotal(session: Session): number {
  return session.slots.reduce((sum, entry) => sum + entry.setsDone, 0);
}

/** האימון כפי שיישמר בהיסטוריה */
export function toFinishedSession(active: ActiveWorkout, now: Date): Session {
  return {
    ...active.session,
    finishedAt: active.session.finishedAt ?? now.toISOString(),
  };
}
