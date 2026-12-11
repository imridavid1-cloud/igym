import type { Slot } from './types';

/** שעון במבנה דקות:שניות, למשל 18:40 */
export function formatClock(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export function formatMinutes(minutes: number): string {
  if (minutes <= 1) return 'דקה';
  if (minutes === 2) return 'שתי דקות';
  return `${minutes} דקות`;
}

/** משך משוער: "כשעה" או "כ-45 דקות" */
export function formatEstimate(minutes: number): string {
  if (minutes >= 50 && minutes <= 70) return 'כשעה';
  return `כ-${Math.max(5, Math.round(minutes / 5) * 5)} דקות`;
}

export function formatDaysAgo(days: number): string {
  if (days <= 0) return 'היום';
  if (days === 1) return 'אתמול';
  if (days === 2) return 'לפני יומיים';
  if (days < 11) return `לפני ${days} ימים`;
  if (days < 14) return `לפני ${days} יום`;
  if (days < 60) {
    const weeks = Math.floor(days / 7);
    return weeks === 2 ? 'לפני שבועיים' : `לפני ${weeks} שבועות`;
  }
  const months = Math.floor(days / 30);
  return months === 2 ? 'לפני חודשיים' : `לפני ${months} חודשים`;
}

export function formatExercises(count: number): string {
  return count === 1 ? 'תרגיל אחד' : `${count} תרגילים`;
}

export function formatSets(count: number): string {
  return count === 1 ? 'סט אחד' : `${count} סטים`;
}

export function formatDuration(sec: number): string {
  return sec === 60 ? 'דקה' : formatClock(sec);
}

/** "3 סטים של 8–10" או "3 סטים של דקה" */
export function formatSlotTarget(slot: Slot): string {
  if (slot.durationSec) return `${formatSets(slot.sets)} של ${formatDuration(slot.durationSec)}`;
  // טווח כמו 8–10 בתוך משפט עברי מתהפך ל-10–8, אז מבודדים אותו כקטע משמאל לימין
  return `${formatSets(slot.sets)} של \u2066${slot.reps}\u2069`;
}
