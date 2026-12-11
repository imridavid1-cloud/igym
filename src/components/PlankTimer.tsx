import { useEffect, useState, type ReactNode } from 'react';
import { completeSet, setPlankDuration } from '../actions';
import { formatClock } from '../format';
import { playDone, unlockAudio } from '../sound';
import { useAppState } from '../store';

const DURATIONS = [45, 60, 90, 120];
const RADIUS = 118;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * טיימר לסט אחד של בטן סטטי.
 * הזמן שנותר מחושב תמיד משעת הסיום (endsAt) ולא מספירת טיקים, כי כשהמסך
 * ננעל או האפליקציה ברקע JavaScript מושהה. בחזרה אחרי ששעת הסיום עברה
 * מוצג מיד מצב "הסתיים".
 */
export function PlankTimer({ secondary }: { secondary: ReactNode }) {
  const duration = useAppState((state) => state.settings.plankDurationSec);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [done, setDone] = useState(false);

  const running = endsAt !== null && !done;
  const remainingSec = running ? Math.max(0, (endsAt - now) / 1000) : done ? 0 : duration;

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= endsAt) {
        setDone(true);
        // אם חזרנו מהרקע הרבה אחרי הסיום, צליל כבר לא רלוונטי
        if (current - endsAt < 2000) playDone();
      }
    };
    const timer = setInterval(tick, 200);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [running, endsAt]);

  const start = () => {
    unlockAudio();
    const current = Date.now();
    setNow(current);
    setEndsAt(current + duration * 1000);
  };

  const stop = () => setEndsAt(null);

  const fraction = done ? 0 : remainingSec / duration;

  return (
    <>
      <div className="timer">
        <svg
          role="img"
          aria-label={done ? 'הסט הסתיים' : `נותרו ${formatClock(Math.ceil(remainingSec))}`}
          width="260"
          height="260"
          viewBox="0 0 260 260"
        >
          <circle cx="130" cy="130" r={RADIUS} fill="none" stroke="var(--surface)" strokeWidth="12" />
          <circle
            cx="130"
            cy="130"
            r={RADIUS}
            fill="none"
            stroke="var(--progress)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
            transform="rotate(-90 130 130)"
          />
        </svg>
        <p className="timer__time ltr" aria-hidden="true">
          {formatClock(Math.ceil(remainingSec))}
        </p>
      </div>

      {done ? (
        <p className="label center" role="status">
          הסט הסתיים
        </p>
      ) : (
        <div className="stack-10">
          <p className="muted muted--sm center">משך הסט</p>
          <div className="durations ltr">
            {DURATIONS.map((seconds) => (
              <button
                key={seconds}
                type="button"
                className="durations__btn"
                aria-pressed={seconds === duration}
                disabled={running}
                onClick={() => setPlankDuration(seconds)}
              >
                {formatClock(seconds)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="bottom-actions">
        {secondary}
        {done ? (
          <button type="button" className="btn-primary" onClick={completeSet}>
            הבא
          </button>
        ) : running ? (
          <button type="button" className="btn-primary btn-primary--stop" onClick={stop}>
            עצור
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={start}>
            התחל
          </button>
        )}
      </div>
    </>
  );
}
