export function CarIcon({ color = "#FF9F0A", size = 24 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M4 13l1.6-4.4A2 2 0 017.5 7.3h9a2 2 0 011.9 1.3L20 13M4 13h16M4 13v4.2a1 1 0 001 1h1.2a1 1 0 001-1V16h9.6v1.2a1 1 0 001 1H19a1 1 0 001-1V13M6.8 15.5h.01M17.2 15.5h.01"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlusIcon({ color = "#FF9F0A", size = 17 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 17 17">
      <path d="M8.5 1.5v14M1.5 8.5h14" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function ChevronRightIcon({ color = "rgba(235,235,245,0.3)", size = 7 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size * 1.71} viewBox="0 0 7 12">
      <path d="M1 1l5 5-5 5" stroke={color} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChevronLeftIcon({ color = "rgba(255,255,255,0.85)", size = 11 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size * 1.64} viewBox="0 0 11 18">
      <path d="M9.5 1.5L2 9l7.5 7.5" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EllipsisIcon({ color = "rgba(235,235,245,0.6)", size = 18 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size * 0.28} viewBox="0 0 18 5">
      <circle cx="2.5" cy="2.5" r="2" fill={color} />
      <circle cx="9" cy="2.5" r="2" fill={color} />
      <circle cx="15.5" cy="2.5" r="2" fill={color} />
    </svg>
  );
}

export function CheckIcon({ color = "#30D158", size = 12 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12">
      <path d="M2 6.5l2.6 2.6L10 3.5" stroke={color} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BellIcon({ color = "#0A84FF", size = 24 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size * 1.08} viewBox="0 0 24 26" fill="none">
      <path
        d="M12 2a7 7 0 00-7 7c0 5-2 6.5-2 6.5h18s-2-1.5-2-6.5a7 7 0 00-7-7zM9.5 20a2.6 2.6 0 005 0"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrashIcon({ color = "rgba(255,69,58,0.85)", size = 15 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size * 1.07} viewBox="0 0 15 16" fill="none">
      <path
        d="M1 3.5h13M12.5 3.5V14a1.5 1.5 0 01-1.5 1.5H4A1.5 1.5 0 012.5 14V3.5M5 3.5V2a1.5 1.5 0 011.5-1.5h2A1.5 1.5 0 0110 2v1.5M5.8 7v5M9.2 7v5"
        stroke={color}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StarIcon({ color = "#FFD60A", size = 12 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z" fill={color} />
    </svg>
  );
}

export function CloseIcon({ color = "rgba(255,255,255,0.7)", size = 8 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 8 8">
      <path d="M1 1l6 6M7 1L1 7" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ArrowUpIcon({ color = "rgba(235,235,245,0.5)", size = 10 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size * 0.6} viewBox="0 0 10 6">
      <path d="M1 5l4-4 4 4" stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ArrowDownIcon({ color = "rgba(235,235,245,0.5)", size = 10 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size * 0.6} viewBox="0 0 10 6">
      <path d="M1 1l4 4 4-4" stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function GarageTabIcon({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        d="M4 13l1.6-4.4A2 2 0 017.5 7.3h9a2 2 0 011.9 1.3L20 13M4 13h16M4 13v4.2a1 1 0 001 1h1.2a1 1 0 001-1V16h9.6v1.2a1 1 0 001 1H19a1 1 0 001-1V13M6.8 15.5h.01M17.2 15.5h.01"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DashboardTabIcon({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M5 20V12M12 20V4M19 20v-6" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function StationsTabIcon({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 21s7-7.58 7-12A7 7 0 0 0 5 9c0 4.42 7 12 7 12z"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9" r="2.3" stroke={color} strokeWidth="1.7" />
    </svg>
  );
}

export function LocationPinIcon({ color = "#FF9F0A", size = 20 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 21s7-7.58 7-12A7 7 0 0 0 5 9c0 4.42 7 12 7 12z"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9" r="2.3" stroke={color} strokeWidth="1.7" />
    </svg>
  );
}

export function CameraIcon({ color = "rgba(255,255,255,0.85)", size = 19 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={(size * 17) / 19} viewBox="0 0 22 19" fill="none">
      <path
        d="M1 6a2 2 0 012-2h2.2L7 1.5h8L16.8 4H19a2 2 0 012 2v9.5a2 2 0 01-2 2H3a2 2 0 01-2-2V6z"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="11" cy="10.5" r="3.6" stroke={color} strokeWidth="1.6" />
    </svg>
  );
}

export function PhotoLibraryIcon({ color = "rgba(255,255,255,0.85)", size = 19 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none">
      <rect x="1" y="1" width="20" height="20" rx="3.5" stroke={color} strokeWidth="1.6" />
      <circle cx="7" cy="7.5" r="2.2" stroke={color} strokeWidth="1.6" />
      <path
        d="M1.8 16.5l5.4-5.4a2 2 0 012.8 0l2.3 2.3M13.2 13.4l1.4-1.4a2 2 0 012.8 0l2.3 2.3"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlusChartIcon({ color = "#FF9F0A", size = 11 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M5 20V12M12 20V4M19 20v-6" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function CircleAddIcon({ color = "rgba(235,235,245,0.5)", size = 15 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="7" stroke={color} strokeWidth="1.5" />
      <path d="M8 5v6M5 8h6" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function RefreshIcon({ color = "#FF9F0A", size = 20 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M20 11a8 8 0 00-14.93-3.5M4 4v4.5h4.5M4 13a8 8 0 0014.93 3.5M20 20v-4.5h-4.5"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SpinnerIcon({ color = "#FF9F0A", size = 14 }: { color?: string; size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        border: `2px solid ${color}4d`,
        borderTopColor: color,
        animation: "spin-ios 0.8s linear infinite",
      }}
    />
  );
}
