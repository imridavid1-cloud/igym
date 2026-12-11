/**
 * צליל סיום לטיימר. ב-iOS מותר לנגן רק אחרי שה-AudioContext נוצר או חודש
 * מתוך לחיצת משתמש, ולכן unlockAudio נקרא בלחיצה על "התחל".
 * כל כישלון כאן שקט: הממשק לא תלוי בצליל.
 */
let context: AudioContext | null = null;

function beep(ctx: AudioContext, at: number, duration: number, volume: number) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(Math.max(volume / 100, 0.0001), at + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(at);
  oscillator.stop(at + duration);
}

export function unlockAudio() {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    context ??= new Ctor();
    void context.resume();
    // צליל כמעט לא נשמע, כדי שספארי יסמן את ההקשר כמופעל
    beep(context, context.currentTime, 0.05, 0.0001);
  } catch {
    /* אין צליל */
  }
}

/** שלושה צפצופים קצרים */
export function playDone() {
  try {
    if (!context) return;
    void context.resume();
    const now = context.currentTime;
    [0, 0.35, 0.7].forEach((offset) => beep(context!, now + offset, 0.25, 0.4));
  } catch {
    /* אין צליל */
  }
}
