import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES } from '../data/exercises';
import { PLANS, planMuscles, totalSets } from '../data/plans';

// רשימת קובצי התמונות שבפועל בתיקייה (הקבצים עצמם לא נטענים)
const imageFiles = Object.keys(import.meta.glob('../../public/exercises/*.jpg')).map(
  (path) => path.replace('../../public/', ''),
);

const byId = new Map(SEED_EXERCISES.map((exercise) => [exercise.id, exercise]));

describe('נתוני ההתחלה', () => {
  it('מזהי התרגילים ייחודיים', () => {
    expect(byId.size).toBe(SEED_EXERCISES.length);
  });

  it('אימון A: 10 משבצות, 31 סטים', () => {
    expect(PLANS.A.slots).toHaveLength(10);
    expect(totalSets(PLANS.A)).toBe(31);
    expect(planMuscles(PLANS.A)).toEqual(['legs', 'triceps', 'back', 'abs']);
  });

  it('אימון B: 9 משבצות, 28 סטים', () => {
    expect(PLANS.B.slots).toHaveLength(9);
    expect(totalSets(PLANS.B)).toBe(28);
    expect(planMuscles(PLANS.B)).toEqual(['chest', 'shoulders', 'biceps', 'abs']);
  });

  it('לכל תרגיל בתוכנית יש תמונה, וכל תמונה קיימת כקובץ מקומי', () => {
    for (const plan of Object.values(PLANS)) {
      for (const slot of plan.slots) {
        expect(byId.get(slot.defaultExerciseId)?.image, slot.defaultExerciseId).toBeTruthy();
      }
    }
    const withImage = SEED_EXERCISES.filter((exercise) => exercise.image);
    expect(withImage.length).toBe(58);
    for (const exercise of withImage) {
      expect(exercise.image).toMatch(/^exercises\/[a-z0-9-]+\.jpg$/);
      expect(imageFiles, exercise.image).toContain(exercise.image);
    }
    // אין קובץ תמונה מיותר שאף תרגיל לא משתמש בו
    expect(imageFiles).toHaveLength(withImage.length);
  });

  it('A ו-B לא חולקים קבוצת שריר מלבד בטן', () => {
    const shared = planMuscles(PLANS.A).filter((muscle) => planMuscles(PLANS.B).includes(muscle));
    expect(shared).toEqual(['abs']);
  });

  it('שני האימונים מסתיימים בבטן סטטי של דקה', () => {
    for (const plan of Object.values(PLANS)) {
      const last = plan.slots[plan.slots.length - 1];
      expect(last.defaultExerciseId).toBe('plank');
      expect(last.sets).toBe(3);
      expect(last.durationSec).toBe(60);
    }
  });

  describe.each(Object.values(PLANS).flatMap((plan) => plan.slots))('משבצת $id', (slot) => {
    const def = byId.get(slot.defaultExerciseId);

    it('תרגיל ברירת המחדל קיים ותואם לשריר ולסוג', () => {
      expect(def).toBeDefined();
      expect(def!.primaryMuscle).toBe(slot.muscle);
      expect(def!.kind).toBe(slot.durationSec ? 'timed' : 'reps');
      expect(Boolean(slot.reps)).toBe(!slot.durationSec);
    });

    it('יש 2 עד 4 חלופות, קיימות, שונות, לאותו שריר ומאותו סוג', () => {
      expect(slot.alternativeIds.length).toBeGreaterThanOrEqual(2);
      expect(slot.alternativeIds.length).toBeLessThanOrEqual(4);
      expect(new Set(slot.alternativeIds).size).toBe(slot.alternativeIds.length);
      expect(slot.alternativeIds).not.toContain(slot.defaultExerciseId);
      for (const id of slot.alternativeIds) {
        const alt = byId.get(id);
        expect(alt, id).toBeDefined();
        expect(alt!.primaryMuscle, id).toBe(slot.muscle);
        expect(alt!.kind, id).toBe(def!.kind);
      }
    });
  });

  it('לדדליפט יש קישור לסרטון', () => {
    expect(byId.get('deadlift')!.videoUrl).toBe('https://www.youtube.com/watch?v=-4qRntuXBSc');
  });
});
