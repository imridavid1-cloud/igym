import { useState, type ChangeEvent, type FormEvent } from 'react';
import { BackIcon } from '../components/icons';
import { MUSCLE_LABELS, MUSCLE_ORDER } from '../data/muscles';
import { fileToDataUrl } from '../image';
import { navigate } from '../router';
import {
  addExercise,
  deleteCustomExercise,
  isExerciseUsed,
  patchExercise,
  selectExercises,
  useAppState,
} from '../store';
import type { Exercise, MuscleGroup } from '../types';
import { isAllowedVideoUrl } from '../validate';

const EQUIPMENT = ['מכונה', 'משקולות חופשיות', 'כבלים', 'משקל גוף'];

/**
 * רק מה שהשתנה נשמר כעריכה. אחרת כל שמירה הייתה מקפיאה את כל השדות,
 * ותמונות או דגשים חדשים שמגיעים בעדכון לא היו מופיעים בתרגיל הזה.
 */
function changedFields(existing: Exercise, fields: Partial<Exercise>): Partial<Exercise> {
  const isEmpty = (value: unknown) =>
    value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
  return Object.fromEntries(
    Object.entries(fields).filter(([key, value]) => {
      const before = existing[key as keyof Exercise];
      if (isEmpty(before) && isEmpty(value)) return false;
      return JSON.stringify(before) !== JSON.stringify(value);
    }),
  );
}

/** עריכת תרגיל קיים (exerciseId) או הוספת תרגיל חדש (בלי exerciseId) */
export function ExerciseEditScreen({ exerciseId }: { exerciseId?: string }) {
  const exercises = useAppState(selectExercises);
  const existing = exerciseId ? exercises.find((e) => e.id === exerciseId) : undefined;
  const isNew = exerciseId === undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [muscle, setMuscle] = useState<MuscleGroup>(existing?.primaryMuscle ?? 'legs');
  const [equipment, setEquipment] = useState(existing?.equipment || EQUIPMENT[0]);
  const [kind, setKind] = useState<Exercise['kind']>(existing?.kind ?? 'reps');
  const [videoUrl, setVideoUrl] = useState(existing?.videoUrl ?? '');
  const [tips, setTips] = useState(existing?.tips?.join('\n') ?? '');
  const [image, setImage] = useState(existing?.image || undefined);
  const [error, setError] = useState('');

  if (!isNew && !existing) {
    return (
      <>
        <div className="topbar">
          <a href="#/exercises" className="icon-btn" aria-label="חזרה לתרגילים">
            <BackIcon />
          </a>
          <h1 className="topbar__heading">התרגיל לא נמצא</h1>
        </div>
      </>
    );
  }

  const canDelete = existing?.id.startsWith('custom-') && !isExerciseUsed(existing.id);

  const pickImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setImage(await fileToDataUrl(file));
      setError('');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'לא ניתן לקרוא את התמונה');
    }
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedUrl = videoUrl.trim();
    if (!trimmedName) return setError('צריך לתת שם לתרגיל');
    if (trimmedUrl && !isAllowedVideoUrl(trimmedUrl)) {
      return setError('הקישור צריך להיות לסרטון ביוטיוב ולהתחיל ב-https');
    }
    const fields = {
      name: trimmedName,
      primaryMuscle: muscle,
      equipment,
      // מחרוזת ריקה נשמרת כ"הוסר", כדי שהסרה תגבר על הערך שבמאגר
      videoUrl: trimmedUrl,
      image: image ?? '',
      tips: tips
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };
    if (existing) patchExercise(existing.id, changedFields(existing, fields));
    else addExercise({ ...fields, secondaryMuscles: [], kind, enabled: true });
    navigate('/exercises');
  };

  const toggleEnabled = () => {
    if (!existing) return;
    patchExercise(existing.id, { enabled: !existing.enabled });
    navigate('/exercises');
  };

  const remove = () => {
    if (existing && deleteCustomExercise(existing.id)) navigate('/exercises');
  };

  return (
    <form className="form" onSubmit={save} noValidate>
      <div className="topbar">
        <a href="#/exercises" className="icon-btn" aria-label="חזרה לתרגילים">
          <BackIcon />
        </a>
        <h1 className="topbar__heading">{isNew ? 'תרגיל חדש' : 'עריכת תרגיל'}</h1>
      </div>

      <div className="field">
        <label htmlFor="ex-name">שם</label>
        <input
          id="ex-name"
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
        />
      </div>

      <div className="field">
        <label htmlFor="ex-muscle">קבוצת שריר</label>
        <select
          id="ex-muscle"
          className="input"
          value={muscle}
          onChange={(event) => setMuscle(event.target.value as MuscleGroup)}
        >
          {MUSCLE_ORDER.map((option) => (
            <option key={option} value={option}>
              {MUSCLE_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="ex-equipment">ציוד</label>
        <select
          id="ex-equipment"
          className="input"
          value={equipment}
          onChange={(event) => setEquipment(event.target.value)}
        >
          {[...new Set([...EQUIPMENT, equipment])].map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      {isNew && (
        <div className="field">
          <label htmlFor="ex-kind">סוג</label>
          <select
            id="ex-kind"
            className="input"
            value={kind}
            onChange={(event) => setKind(event.target.value as Exercise['kind'])}
          >
            <option value="reps">סטים וחזרות</option>
            <option value="timed">החזקה לפי זמן (כמו בטן סטטי)</option>
          </select>
        </div>
      )}

      <div className="field">
        <label htmlFor="ex-video">קישור לסרטון ביוטיוב</label>
        <input
          id="ex-video"
          className="input ltr"
          type="url"
          inputMode="url"
          placeholder="https://www.youtube.com/watch?v=..."
          value={videoUrl}
          onChange={(event) => setVideoUrl(event.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="ex-tips">דגשי ביצוע (שורה לכל דגש)</label>
        <textarea
          id="ex-tips"
          className="input input--multiline"
          rows={4}
          value={tips}
          onChange={(event) => setTips(event.target.value)}
        />
      </div>

      <div className="field">
        <span id="ex-image-label">תמונה</span>
        {image && <img className="exercise-image" src={image} alt="" />}
        <div className="grid-2">
          <label className="btn-outline file-button">
            {image ? 'החלפת תמונה' : 'בחירת תמונה'}
            <input
              type="file"
              accept="image/*"
              className="visually-hidden"
              aria-labelledby="ex-image-label"
              onChange={pickImage}
            />
          </label>
          {image && (
            <button type="button" className="btn-outline" onClick={() => setImage(undefined)}>
              הסרת התמונה
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}

      <div className="bottom-actions">
        {existing && (
          <button type="button" className="btn-outline" onClick={toggleEnabled}>
            {existing.enabled ? 'השבתת התרגיל' : 'הפעלת התרגיל'}
          </button>
        )}
        {canDelete && (
          <button type="button" className="btn-outline btn-outline--danger" onClick={remove}>
            מחיקת התרגיל
          </button>
        )}
        <button type="submit" className="btn-primary btn-primary--md">
          שמירה
        </button>
      </div>
    </form>
  );
}
