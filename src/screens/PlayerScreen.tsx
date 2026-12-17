import { useRef, useState, type FormEvent } from 'react';
import { completeSet, discardWorkout, endWorkoutEarly, skipSlot, undoSet } from '../actions';
import { ExerciseThumb } from '../components/ExerciseThumb';
import { HowTo } from '../components/HowTo';
import { CloseIcon } from '../components/icons';
import { PlankTimer } from '../components/PlankTimer';
import { MUSCLE_LABELS } from '../data/muscles';
import { PLANS } from '../data/plans';
import { formatClock } from '../format';
import { useNow } from '../hooks';
import { navigate } from '../router';
import { patchExercise, selectExercises, useAppState } from '../store';
import type { ActiveWorkout, Exercise } from '../types';
import { canUndo, setsDoneTotal } from '../workout';

function Progress({ active }: { active: ActiveWorkout }) {
  const { slots } = active.session;
  return (
    <div
      className="progress"
      role="img"
      aria-label={`התקדמות: תרגיל ${active.slotIndex + 1} מתוך ${slots.length}`}
      style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }}
    >
      {slots.map((entry, index) => {
        let state = 'todo';
        if (index === active.slotIndex) state = 'current';
        else if (index < active.slotIndex) state = entry.status === 'skipped' ? 'skipped' : 'done';
        return <span key={entry.slotId} className={`progress__seg progress__seg--${state}`} />;
      })}
    </div>
  );
}

/** שורה קטנה ואפורה למשקל האחרון. לא חובה ולא בולטת. */
function WeightLine({ exercise }: { exercise: Exercise }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');

  const open = () => {
    setValue(exercise.lastWeightKg?.toString() ?? '');
    setEditing(true);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    const kg = Number(value.replace(',', '.'));
    const valid = value.trim() !== '' && Number.isFinite(kg) && kg >= 0 && kg < 1000;
    patchExercise(exercise.id, { lastWeightKg: valid ? kg : undefined });
    setEditing(false);
  };

  if (editing) {
    return (
      <form className="weight-form" onSubmit={save}>
        <label htmlFor="weight" className="muted muted--sm">
          משקל בק״ג
        </label>
        <input
          id="weight"
          className="weight-form__input ltr"
          inputMode="decimal"
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <button type="submit" className="btn-text btn-text--accent">
          שמור
        </button>
      </form>
    );
  }

  return (
    <button type="button" className="btn-text" onClick={open}>
      {exercise.lastWeightKg !== undefined ? (
        <>
          משקל אחרון: <span className="ltr">{exercise.lastWeightKg}</span> ק״ג · עדכון
        </>
      ) : (
        'הוסף משקל'
      )}
    </button>
  );
}

export function PlayerScreen({ active }: { active: ActiveWorkout }) {
  const exercises = useAppState(selectExercises);
  const now = useNow();
  const closeDialog = useRef<HTMLDialogElement>(null);

  const { session, slotIndex } = active;
  const plan = PLANS[session.planId];
  const slot = plan.slots[slotIndex];
  const entry = session.slots[slotIndex];
  const findExercise = (id: string) => exercises.find((exercise) => exercise.id === id);
  const exercise = findExercise(entry.exerciseId);
  const nextEntry = session.slots[slotIndex + 1];
  const next = nextEntry && findExercise(nextEntry.exerciseId);
  const elapsedSec = (now.getTime() - new Date(session.startedAt).getTime()) / 1000;
  const name = exercise?.name ?? 'תרגיל לא ידוע';

  // שורת "אחריו" וכפתורי דילוג והחלפה, משותפים לתרגיל רגיל ולטיימר
  const secondary = (
    <>
      <div className="next-up muted muted--sm">
        {next && <ExerciseThumb exercise={next} small />}
        <p>{next ? `אחריו: ${next.name}` : 'זה התרגיל האחרון'}</p>
      </div>
      <div className="grid-2">
        <button type="button" className="btn-outline" onClick={skipSlot}>
          דלג על התרגיל
        </button>
        <a href="#/workout/swap" className="btn-outline">
          החלף תרגיל
        </a>
      </div>
      {slot.durationSec !== undefined && (
        <button
          type="button"
          className="btn-text center"
          onClick={undoSet}
          disabled={!canUndo(active)}
        >
          חזרה סט אחד
        </button>
      )}
    </>
  );

  const discard = () => {
    discardWorkout();
    navigate('/');
  };

  return (
    <>
      <div className="stack-12">
        <div className="topbar topbar--spread">
          <button
            type="button"
            className="icon-btn"
            aria-label="סגירת האימון"
            onClick={() => closeDialog.current?.showModal()}
          >
            <CloseIcon />
          </button>
          <p className="topbar__title">
            {plan.name} · תרגיל {slotIndex + 1} מתוך {plan.slots.length}
          </p>
          <p className="topbar__clock ltr" aria-label="זמן שעבר">
            {formatClock(elapsedSec)}
          </p>
        </div>
        <Progress active={active} />
      </div>

      {slot.durationSec ? (
        <>
          <div className="with-thumb">
            <ExerciseThumb exercise={exercise} />
            <div className="stack-2">
              <p className="label">{MUSCLE_LABELS[slot.muscle]}</p>
              <h1 className="exercise-name">{name}</h1>
              <p className="muted">
                סט {entry.setsDone + 1} מתוך {slot.sets}
              </p>
            </div>
            {exercise && <HowTo exercise={exercise} />}
          </div>
          {/* key: טיימר חדש לכל סט */}
          <PlankTimer key={`${slotIndex}-${entry.setsDone}`} secondary={secondary} />
        </>
      ) : (
        <>
          {exercise?.image ? (
            <img className="exercise-image" src={exercise.image} alt="" />
          ) : (
            <div className="exercise-image exercise-image--empty">{name}</div>
          )}

      <div className="stack-6">
        <p className="label">{MUSCLE_LABELS[slot.muscle]}</p>
        <h1 className="exercise-name">{name}</h1>
        {exercise && <HowTo exercise={exercise} />}
      </div>

      <div className="set-card">
        <div className="stack-2">
          <p className="muted">סט</p>
          <p className="big-number">
            {entry.setsDone + 1} <span className="big-number__of">מתוך {slot.sets}</span>
          </p>
        </div>
        <div className="stack-2 set-card__end">
          <p className="muted">חזרות</p>
          <p className="big-number ltr">{slot.reps}</p>
        </div>
      </div>

      <div className="row-spread">
        {exercise ? <WeightLine key={exercise.id} exercise={exercise} /> : <span />}
        <button type="button" className="btn-text" onClick={undoSet} disabled={!canUndo(active)}>
          חזרה סט אחד
        </button>
      </div>

      <div className="bottom-actions">
        {secondary}
        <button type="button" className="btn-primary" onClick={completeSet}>
          הבא
        </button>
      </div>
        </>
      )}

      <dialog ref={closeDialog} className="dialog" aria-labelledby="close-title">
        <h2 id="close-title" className="dialog__title">
          לסגור את האימון?
        </h2>
        <p className="muted">האימון נשמר אוטומטית, אז אפשר גם פשוט לצאת ולחזור אליו אחר כך.</p>
        <div className="dialog__actions">
          <button type="button" className="btn-primary btn-primary--md" onClick={() => closeDialog.current?.close()}>
            להמשיך באימון
          </button>
          {setsDoneTotal(session) > 0 && (
            <button type="button" className="btn-outline" onClick={endWorkoutEarly}>
              לסיים עכשיו ולשמור
            </button>
          )}
          <button type="button" className="btn-outline btn-outline--danger" onClick={discard}>
            לבטל את האימון בלי לשמור
          </button>
        </div>
      </dialog>
    </>
  );
}
