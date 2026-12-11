import { useSyncExternalStore } from 'react';

// ניווט מבוסס hash: עובד באירוח סטטי בלי הגדרות שרת, וגם בלי רשת.
export type TabRoute = '/' | '/exercises' | '/history';

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function getPath(): string {
  const path = window.location.hash.replace(/^#/, '');
  return path === '' ? '/' : path;
}

export function useRoute(): string {
  return useSyncExternalStore(subscribe, getPath);
}

export function navigate(path: string) {
  window.location.hash = path;
}
