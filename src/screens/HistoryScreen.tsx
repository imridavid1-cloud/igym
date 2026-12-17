import { useRef, useState, type ChangeEvent } from 'react';
import { exportToFile } from '../backup';
import { ExerciseThumb } from '../components/ExerciseThumb';
import { BackIcon, ForwardIcon } from '../components/icons';
import { PLANS, totalSets } from '../data/plans';
import { formatMinutes } from '../format';
import { dayKey, sessionMinutes } from '../rules';
import { clearAll, hasUserData, importBackup, selectExercises, useAppState } from '../store';
import type { Exercise, Session } from '../types';
import { setsDoneTotal } from '../workout';

const WEEKDAYS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
const monthFormat = new Intl.DateTimeFormat('he-IL', { month: 'long', year: 'numeric' });
const dayFormat = new Intl.DateTimeFormat('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
const timeFormat = new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit' });
const dateTimeFormat = new Intl.DateTimeFormat('he-IL', { dateStyle: 'long' });

function SessionDetails({ session, exercises }: { session: Session; exercises: Exercise[] }) {
  const plan = PLANS[session.planId];
  const find = (id: string) => exercises.find((e) => e.id === id);
  const nameOf = (id: string) => find(id)?.name ?? 'תרגיל שנמחק';

  return (
    <section className="card card--compact">
      <p className="card__headline">
        {plan.name} · <span className="ltr">{timeFormat.format(new Date(session.startedAt))}</span>
      </p>
      <p className="muted">
        {formatMinutes(sessionMinutes(session))} · {setsDoneTotal(session)} מתוך {totalSets(plan)}{' '}
        סטים
      </p>
      <ul className="details">
        {session.slots.map((entry, index) => {
          const slot = plan.slots[index];
          const swapped = slot && entry.exerciseId !== slot.defaultExerciseId;
          const status =
            entry.status === 'done'
              ? 'בוצע'
              : entry.status === 'skipped'
                ? 'דולג'
                : `${entry.setsDone} מתוך ${slot?.sets ?? '?'} סטים`;
          return (
            <li key={entry.slotId} className="details__row">
              <ExerciseThumb exercise={find(entry.exerciseId)} small />
              <span className="stack-2 details__name">
                <span className={entry.status === 'skipped' ? 'muted' : undefined}>
                  {nameOf(entry.exerciseId)}
                </span>
                {swapped && (
                  <span className="muted muted--sm">הוחלף, במקום {nameOf(slot.defaultExerciseId)}</span>
                )}
              </span>
              <span className={`details__status details__status--${entry.status}`}>{status}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Backup() {
  const state = useAppState((current) => current);
  const fileInput = useRef<HTMLInputElement>(null);
  const importDialog = useRef<HTMLDialogElement>(null);
  const clearDialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  const runImport = (text: string) => {
    try {
      importBackup(text);
      setMessage({ text: 'הגיבוי יובא בהצלחה.' });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'הייבוא נכשל', error: true });
    }
    setPending(null);
    importDialog.current?.close();
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const text = await file.text();
    // לפני שדורסים נתונים קיימים מבקשים אישור מפורש
    if (hasUserData(state)) {
      setPending(text);
      importDialog.current?.showModal();
    } else {
      runImport(text);
    }
  };

  const onExport = async () => {
    try {
      const result = await exportToFile();
      if (result !== 'cancelled') setMessage({ text: 'הגיבוי נשמר.' });
    } catch {
      setMessage({ text: 'הייצוא נכשל', error: true });
    }
  };

  const onClear = () => {
    clearAll();
    clearDialog.current?.close();
    setMessage({ text: 'כל הנתונים נמחקו.' });
  };

  const last = state.settings.lastBackupAt;

  return (
    <section className="stack-12" aria-labelledby="backup-title">
      <h2 id="backup-title" className="label">
        גיבוי
      </h2>
      <p className="muted">
        הנתונים נשמרים רק במכשיר הזה.{' '}
        {last ? `גיבוי אחרון: ${dateTimeFormat.format(new Date(last))}.` : 'עוד לא נעשה גיבוי.'}
      </p>
      <div className="grid-2">
        <button type="button" className="btn-outline" onClick={onExport}>
          ייצוא גיבוי
        </button>
        <button type="button" className="btn-outline" onClick={() => fileInput.current?.click()}>
          ייבוא מקובץ
        </button>
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="visually-hidden"
        aria-label="קובץ גיבוי לייבוא"
        tabIndex={-1}
        onChange={onFile}
      />
      {message && (
        <p className={message.error ? 'warning' : 'muted'} role="status">
          {message.text}
        </p>
      )}
      <button
        type="button"
        className="btn-text btn-text--danger center"
        onClick={() => clearDialog.current?.showModal()}
      >
        מחיקת כל הנתונים
      </button>

      <dialog ref={importDialog} className="dialog" aria-labelledby="import-title">
        <h2 id="import-title" className="dialog__title">
          להחליף את הנתונים הקיימים?
        </h2>
        <p className="muted">
          הייבוא ימחק את מה שיש עכשיו במכשיר ({state.sessions.length} אימונים) ויחליף אותו בתוכן
          הקובץ. כדאי לייצא גיבוי לפני כן.
        </p>
        <div className="dialog__actions">
          <button type="button" className="btn-outline" onClick={onExport}>
            ייצוא גיבוי קודם
          </button>
          <button
            type="button"
            className="btn-outline btn-outline--danger"
            onClick={() => pending !== null && runImport(pending)}
          >
            לייבא ולהחליף
          </button>
          <button
            type="button"
            className="btn-primary btn-primary--md"
            onClick={() => importDialog.current?.close()}
          >
            ביטול
          </button>
        </div>
      </dialog>

      <dialog ref={clearDialog} className="dialog" aria-labelledby="clear-title">
        <h2 id="clear-title" className="dialog__title">
          למחוק את כל הנתונים?
        </h2>
        <p className="muted">
          ההיסטוריה, העריכות לתרגילים והתרגילים שהוספת יימחקו מהמכשיר. אי אפשר לבטל את זה, אלא רק
          לייבא גיבוי.
        </p>
        <div className="dialog__actions">
          <button type="button" className="btn-outline btn-outline--danger" onClick={onClear}>
            למחוק הכול
          </button>
          <button
            type="button"
            className="btn-primary btn-primary--md"
            onClick={() => clearDialog.current?.close()}
          >
            ביטול
          </button>
        </div>
      </dialog>
    </section>
  );
}

export function HistoryScreen() {
  const sessions = useAppState((state) => state.sessions);
  const exercises = useAppState(selectExercises);
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState<string | null>(null);

  const byDay = new Map<string, Session[]>();
  for (const session of [...sessions].sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
    const key = dayKey(session.startedAt);
    byDay.set(key, [...(byDay.get(key) ?? []), session]);
  }

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const offset = month.getDay(); // יום ראשון בעמודה הראשונה
  const keys = Array.from({ length: daysInMonth }, (_, i) => dayKey(new Date(year, monthIndex, i + 1)));
  const isCurrentMonth = year === today.getFullYear() && monthIndex === today.getMonth();

  // בלי בחירה מפורשת מוצג היום האחרון בחודש שיש בו אימון
  const shownKey =
    selected && keys.includes(selected) ? selected : [...keys].reverse().find((k) => byDay.has(k));
  const shown = shownKey ? (byDay.get(shownKey) ?? []) : [];
  const monthCount = keys.reduce((sum, key) => sum + (byDay.get(key)?.length ?? 0), 0);

  const shift = (delta: number) => {
    setMonth(new Date(year, monthIndex + delta, 1));
    setSelected(null);
  };

  return (
    <>
      <header className="screen-header">
        <h1 className="screen-header__title">היסטוריה</h1>
      </header>

      <section className="card card--compact" aria-label="לוח חודשי">
        <div className="row-spread">
          <button type="button" className="icon-btn icon-btn--surface" aria-label="החודש הקודם" onClick={() => shift(-1)}>
            <BackIcon />
          </button>
          <p className="card__headline" aria-live="polite">
            {monthFormat.format(month)}
          </p>
          <button
            type="button"
            className="icon-btn icon-btn--surface"
            aria-label="החודש הבא"
            onClick={() => shift(1)}
            disabled={isCurrentMonth}
          >
            <ForwardIcon />
          </button>
        </div>
        <div className="calendar">
          {WEEKDAYS.map((label) => (
            <span key={label} className="calendar__weekday">
              {label}
            </span>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <span key={`pad-${i}`} />
          ))}
          {keys.map((key, index) => {
            const daySessions = byDay.get(key);
            const classes = ['calendar__day'];
            if (key === dayKey(today)) classes.push('calendar__day--today');
            if (key === shownKey) classes.push('calendar__day--selected');
            if (!daySessions) {
              return (
                <span key={key} className={classes.join(' ')}>
                  <span className="calendar__num">{index + 1}</span>
                </span>
              );
            }
            const letters = [...new Set(daySessions.map((s) => s.planId))].join('');
            return (
              <button
                key={key}
                type="button"
                className={[...classes, 'calendar__day--done'].join(' ')}
                aria-pressed={key === shownKey}
                aria-label={`${index + 1} בחודש, אימון ${letters}`}
                onClick={() => setSelected(key)}
              >
                <span className="calendar__num">{index + 1}</span>
                <span className="calendar__plan">{letters}</span>
              </button>
            );
          })}
        </div>
        <p className="muted muted--sm">
          {monthCount === 0
            ? 'אין אימונים בחודש הזה'
            : monthCount === 1
              ? 'אימון אחד בחודש הזה'
              : `${monthCount} אימונים בחודש הזה`}
        </p>
      </section>

      {shownKey && (
        <section className="stack-12" aria-label="פרטי האימון">
          <h2 className="label">{dayFormat.format(new Date(shown[0].startedAt))}</h2>
          {shown.map((session) => (
            <SessionDetails key={session.id} session={session} exercises={exercises} />
          ))}
        </section>
      )}

      <Backup />
    </>
  );
}
