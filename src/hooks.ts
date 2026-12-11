import { useEffect, useState } from 'react';

/** הזמן הנוכחי, מתעדכן כל שנייה */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/**
 * משאיר את המסך דולק כל עוד enabled.
 * הדפדפן משחרר את הנעילה כשהאפליקציה עוברת לרקע, אז מבקשים אותה שוב בחזרה.
 * כישלון (API חסר, חיסכון בסוללה) לא עוצר את האימון.
 */
export function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) void sentinel.release();
        else lock = sentinel;
      } catch {
        /* האימון ממשיך לעבוד גם בלי זה */
      }
    };

    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, [enabled]);
}
