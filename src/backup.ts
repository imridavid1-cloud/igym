import { dayKey } from './rules';
import { exportBackup, recordBackup } from './store';

export type ExportResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * מייצא את כל הנתונים לקובץ JSON.
 * באייפון נפתח גיליון השיתוף (שמירה ל"קבצים", מייל, AirDrop).
 * כשאין שיתוף קבצים, הקובץ יורד כהורדה רגילה.
 */
export async function exportToFile(): Promise<ExportResult> {
  const name = `igym-backup-${dayKey(new Date())}.json`;
  const text = exportBackup();
  const file = new File([text], name, { type: 'application/json' });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'גיבוי iGym' });
      recordBackup();
      return 'shared';
    } catch (error) {
      // המשתמש סגר את גיליון השיתוף: לא נחשב גיבוי, ולא מורידים קובץ מאחורי גבו
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // כל כישלון אחר: ממשיכים להורדה רגילה
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  recordBackup();
  return 'downloaded';
}
