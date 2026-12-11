import type { TabRoute } from '../router';

const TABS: { path: TabRoute; label: string }[] = [
  { path: '/', label: 'בית' },
  { path: '/exercises', label: 'תרגילים' },
  { path: '/history', label: 'היסטוריה' },
];

export function BottomNav({ current }: { current: string }) {
  const active = TABS.some((t) => t.path === current) ? current : '/';
  return (
    <nav className="bottom-nav" aria-label="ניווט ראשי">
      {TABS.map((tab) => (
        <a
          key={tab.path}
          href={`#${tab.path}`}
          className="bottom-nav__tab"
          aria-current={tab.path === active ? 'page' : undefined}
        >
          {tab.label}
        </a>
      ))}
    </nav>
  );
}
