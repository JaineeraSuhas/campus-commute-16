// The Humsafar mark: a small car on a rounded square. It follows the theme colours.
export const HumsafarMark = ({ size = 28, className = "" }: { size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect width="64" height="64" rx="15" fill="hsl(var(--primary))" />
    <g fill="hsl(var(--primary-foreground))">
      <path d="M18.5 30 L23.5 20.5 Q24.5 19 26.5 19 H38 Q40 19 41 20.5 L46 30 Z" />
      <rect x="9" y="29" width="46" height="15" rx="5" />
      <circle cx="21" cy="45" r="7.5" fill="hsl(var(--primary))" />
      <circle cx="43" cy="45" r="7.5" fill="hsl(var(--primary))" />
      <circle cx="21" cy="45" r="5.3" />
      <circle cx="43" cy="45" r="5.3" />
    </g>
    <g fill="hsl(var(--primary))">
      <path d="M24.3 29 L28 22 H31 V29 Z" />
      <path d="M33.5 29 V22 H37.2 L40.7 29 Z" />
      <rect x="49.5" y="33" width="4" height="3.2" rx="1" />
      <circle cx="21" cy="45" r="1.8" />
      <circle cx="43" cy="45" r="1.8" />
    </g>
  </svg>
);

export default HumsafarMark;
