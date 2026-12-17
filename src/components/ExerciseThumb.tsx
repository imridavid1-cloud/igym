import type { Exercise } from '../types';

/** תמונה קטנה של תרגיל. לתרגיל בלי תמונה מוצגת האות הראשונה של שמו. */
export function ExerciseThumb({ exercise, small }: { exercise?: Exercise; small?: boolean }) {
  const className = small ? 'thumb thumb--small' : 'thumb';
  if (exercise?.image) return <img className={className} src={exercise.image} alt="" />;
  return (
    <span className={className} aria-hidden="true">
      {exercise?.name.charAt(0) ?? ''}
    </span>
  );
}
