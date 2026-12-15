// One logo per panel. Colours follow the active role theme (blue rider, green driver, purple admin).
type Role = "rider" | "driver" | "admin";

export const RoleMark = ({ role, size = 32 }: { role: Role; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="16" fill="hsl(var(--primary))" />
    <g fill="hsl(var(--primary-foreground))">
      {role === "rider" && (
        <>
          {/* map pin: where you are going */}
          <path d="M32 11c-8.3 0-15 6.4-15 14.4 0 10.2 12.4 23.4 14 25.1a1.5 1.5 0 0 0 2 0c1.6-1.7 14-14.9 14-25.1C47 17.4 40.3 11 32 11Z" />
          <circle cx="32" cy="25.5" r="5.8" fill="hsl(var(--primary))" />
        </>
      )}
      {role === "driver" && (
        <>
          {/* steering wheel */}
          <circle cx="32" cy="32" r="19" fill="none" stroke="hsl(var(--primary-foreground))" strokeWidth="5" />
          <circle cx="32" cy="32" r="5" />
          <path d="M14 30h13M37 30h13M32 37v14" stroke="hsl(var(--primary-foreground))" strokeWidth="5" strokeLinecap="round" fill="none" />
        </>
      )}
      {role === "admin" && (
        <>
          {/* shield with a tick */}
          <path d="M32 10.500 15 17v13.500c0 11 7.300 19.600 16.200 23a2 2 0 0 0 1.600 0C41.700 50.100 49 41.500 49 30.500V17L32 10.500Z" />
          <path d="m24.500 31.500 5.200 5.200L40 26.200" fill="none" stroke="hsl(var(--primary))" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </g>
  </svg>
);

export default RoleMark;
