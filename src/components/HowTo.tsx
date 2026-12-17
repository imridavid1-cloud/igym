import { useRef } from 'react';
import type { Exercise } from '../types';

/** כפתור "איך מבצעים" שפותח את דגשי הביצוע והסרטון. לא מוצג כשאין לתרגיל הסבר. */
export function HowTo({ exercise }: { exercise: Exercise }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const tips = exercise.tips ?? [];
  if (tips.length === 0 && !exercise.videoUrl) return null;

  return (
    <>
      <button type="button" className="link-video" onClick={() => dialog.current?.showModal()}>
        איך מבצעים
      </button>
      <dialog ref={dialog} className="dialog" aria-labelledby="howto-title">
        <h2 id="howto-title" className="dialog__title">
          {exercise.name}
        </h2>
        {tips.length > 0 && (
          <ul className="tips">
            {tips.map((tip, index) => (
              <li key={index}>{tip}</li>
            ))}
          </ul>
        )}
        <div className="dialog__actions">
          {exercise.videoUrl && (
            <a
              className="btn-outline"
              href={exercise.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              לסרטון ביוטיוב
            </a>
          )}
          <button
            type="button"
            className="btn-primary btn-primary--md"
            onClick={() => dialog.current?.close()}
          >
            חזרה לאימון
          </button>
        </div>
      </dialog>
    </>
  );
}
