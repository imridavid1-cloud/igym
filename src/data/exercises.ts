import type { Exercise, MuscleGroup } from '../types';
import { EXERCISE_IMAGES } from './images';
import { EXERCISE_TIPS } from './tips';

const MACHINE = 'מכונה';
const FREE = 'משקולות חופשיות';
const CABLES = 'כבלים';
const BODY = 'משקל גוף';

function ex(
  id: string,
  name: string,
  primaryMuscle: MuscleGroup,
  equipment: string,
  extra: Partial<Exercise> = {},
): Exercise {
  return {
    id,
    name,
    primaryMuscle,
    secondaryMuscles: [],
    equipment,
    kind: 'reps',
    enabled: true,
    image: EXERCISE_IMAGES[id],
    tips: EXERCISE_TIPS[id],
    ...extra,
  };
}

/**
 * מאגר התרגילים שמגיע עם האפליקציה.
 * עריכות של המשתמש נשמרות בנפרד (ראו store.ts) ולא נדרסות כשהקובץ הזה מתעדכן.
 * החלופות (כל מה שלא מופיע בטבלאות באפיון) אושרו על ידי המשתמש בדצמבר 2026.
 */
export const SEED_EXERCISES: Exercise[] = [
  // רגליים
  ex('squat', 'סקוואט', 'legs', FREE),
  ex('deep-squat', 'דיפ סקוואט', 'legs', FREE),
  ex('deadlift', 'דדליפט', 'legs', FREE, {
    secondaryMuscles: ['back'],
    videoUrl: 'https://www.youtube.com/watch?v=-4qRntuXBSc',
  }),
  ex('forward-lunge', 'מכרעים בפסיעה לפנים', 'legs', FREE),
  ex('leg-press', 'לחיצת רגליים', 'legs', MACHINE),
  ex('goblet-squat', 'סקוואט גביע', 'legs', FREE),
  ex('hack-squat', 'האק סקוואט', 'legs', MACHINE),
  ex('bulgarian-split-squat', 'סקוואט בולגרי', 'legs', FREE),
  ex('romanian-deadlift', 'דדליפט רומני', 'legs', FREE, { secondaryMuscles: ['back'] }),
  ex('leg-curl', 'כפיפת ברכיים במכונה', 'legs', MACHINE),
  ex('reverse-lunge', 'מכרעים בפסיעה לאחור', 'legs', FREE),
  ex('walking-lunge', 'מכרעים בהליכה', 'legs', FREE),

  // יד אחורית
  ex('triceps-pushdown', 'פשיטת מרפקים בפולי עליון', 'triceps', CABLES),
  ex('french-press', 'לחיצה צרפתית', 'triceps', FREE),
  ex('rope-pushdown', 'פשיטת מרפקים עם חבל', 'triceps', CABLES),
  ex('bench-dips', 'מקבילים על ספסל', 'triceps', BODY),
  ex('triceps-kickback', 'פשיטת מרפק לאחור', 'triceps', FREE),
  ex('overhead-triceps-extension', 'פשיטת מרפקים מעל הראש', 'triceps', FREE),
  ex('close-grip-bench-press', 'לחיצת חזה באחיזה צרה', 'triceps', FREE, {
    secondaryMuscles: ['chest'],
  }),

  // גב
  ex('lat-pulldown', 'גב פולי עליון', 'back', CABLES, { secondaryMuscles: ['biceps'] }),
  ex('machine-row', 'חתירה במכונה ייעודית', 'back', MACHINE, { secondaryMuscles: ['biceps'] }),
  ex('dumbbell-row', 'חתירה במשקולות חופשיות (מסור)', 'back', FREE, {
    secondaryMuscles: ['biceps'],
  }),
  ex('pull-up', 'מתח', 'back', BODY, { secondaryMuscles: ['biceps'] }),
  ex('close-grip-pulldown', 'פולי עליון באחיזה צרה', 'back', CABLES, {
    secondaryMuscles: ['biceps'],
  }),
  ex('straight-arm-pulldown', 'פולאובר בכבל בידיים ישרות', 'back', CABLES),
  ex('seated-cable-row', 'חתירה בפולי תחתון', 'back', CABLES, { secondaryMuscles: ['biceps'] }),
  ex('t-bar-row', 'חתירת טי-בר', 'back', FREE, { secondaryMuscles: ['biceps'] }),
  ex('barbell-row', 'חתירה במוט בהטיה', 'back', FREE, { secondaryMuscles: ['biceps'] }),

  // חזה
  ex('pec-fly', 'לחיצת פרפר', 'chest', MACHINE),
  ex('decline-press', 'לחיצת חזה, שיפוע שלילי', 'chest', FREE, {
    secondaryMuscles: ['triceps'],
  }),
  ex('flat-press', 'לחיצת חזה, שיפוע רגיל', 'chest', FREE, { secondaryMuscles: ['triceps'] }),
  ex('incline-press', 'לחיצת חזה, שיפוע חיובי', 'chest', FREE, {
    secondaryMuscles: ['triceps', 'shoulders'],
  }),
  ex('dumbbell-fly', 'פרפר עם משקולות יד', 'chest', FREE),
  ex('cable-crossover', 'קרוס אובר בכבלים', 'chest', CABLES),
  ex('machine-chest-press', 'לחיצת חזה במכונה', 'chest', MACHINE, {
    secondaryMuscles: ['triceps'],
  }),
  ex('dumbbell-bench-press', 'לחיצת חזה עם משקולות יד', 'chest', FREE, {
    secondaryMuscles: ['triceps'],
  }),
  ex('push-up', 'שכיבות סמיכה', 'chest', BODY, { secondaryMuscles: ['triceps'] }),
  ex('decline-dumbbell-press', 'לחיצת חזה בשיפוע שלילי עם משקולות יד', 'chest', FREE, {
    secondaryMuscles: ['triceps'],
  }),
  ex('chest-dips', 'מקבילים', 'chest', BODY, { secondaryMuscles: ['triceps'] }),
  ex('incline-dumbbell-press', 'לחיצת חזה בשיפוע חיובי עם משקולות יד', 'chest', FREE, {
    secondaryMuscles: ['triceps', 'shoulders'],
  }),
  ex('decline-push-up', 'שכיבות סמיכה ברגליים מוגבהות', 'chest', BODY, {
    secondaryMuscles: ['triceps', 'shoulders'],
  }),

  // כתפיים
  ex('shoulder-press', 'לחיצת כתפיים', 'shoulders', FREE, { secondaryMuscles: ['triceps'] }),
  ex('lateral-raise', 'הרחקת כתפיים בעמידה', 'shoulders', FREE),
  ex('machine-shoulder-press', 'לחיצת כתפיים במכונה', 'shoulders', MACHINE, {
    secondaryMuscles: ['triceps'],
  }),
  ex('arnold-press', 'לחיצת ארנולד', 'shoulders', FREE, { secondaryMuscles: ['triceps'] }),
  ex('cable-lateral-raise', 'הרחקת כתפיים בכבל', 'shoulders', CABLES),
  ex('front-raise', 'הרמה קדמית', 'shoulders', FREE),
  ex('upright-row', 'חתירה לסנטר', 'shoulders', FREE),

  // יד קדמית
  ex('dumbbell-curl', 'יד קדמית עם משקולת יד', 'biceps', FREE),
  ex('hammer-curl', 'פטישים', 'biceps', FREE),
  ex('barbell-curl', 'כפיפת מרפקים עם מוט', 'biceps', FREE),
  ex('cable-curl', 'כפיפת מרפקים בפולי תחתון', 'biceps', CABLES),
  ex('preacher-curl', 'כפיפת מרפקים על ספסל כומר', 'biceps', FREE),
  ex('concentration-curl', 'כפיפת ריכוז', 'biceps', FREE),
  ex('rope-hammer-curl', 'פטישים עם חבל בפולי', 'biceps', CABLES),
  ex('incline-dumbbell-curl', 'כפיפת מרפקים בשיפוע', 'biceps', FREE),

  // בטן
  ex('plank', 'בטן סטטי', 'abs', BODY, { kind: 'timed' }),
  ex('side-plank', 'פלאנק צידי', 'abs', BODY, { kind: 'timed' }),
  ex('hollow-hold', 'החזקת סירה', 'abs', BODY, { kind: 'timed' }),
];
