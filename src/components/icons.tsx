const common = {
  'aria-hidden': true,
  width: 18,
  height: 18,
  viewBox: '0 0 18 18',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export function CloseIcon() {
  return (
    <svg {...common}>
      <path d="M3 3l12 12M15 3L3 15" />
    </svg>
  );
}

export function ForwardIcon() {
  return (
    <svg {...common}>
      <path d="M11 3L5 9l6 6" />
    </svg>
  );
}

/** חץ חזרה. ב-RTL "אחורה" פונה ימינה. */
export function BackIcon() {
  return (
    <svg {...common}>
      <path d="M7 3l6 6-6 6" />
    </svg>
  );
}
