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

export function CloseIcon({ color = "rgba(255,255,255,0.7)", size = 8 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 8 8">
      <path d="M1 1l6 6M7 1L1 7" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export type TabIconShape = { d: string; evenOdd?: boolean; stroke?: number };

function roundRectPath(x: number, y: number, w: number, h: number, r: number) {
  const n = (v: number) => +v.toFixed(3);
  const iw = n(w - 2 * r);
  const ih = n(h - 2 * r);
  return `M${n(x + r)} ${y}h${iw}a${r} ${r} 0 0 1 ${r} ${r}v${ih}a${r} ${r} 0 0 1 -${r} ${r}h-${iw}a${r} ${r} 0 0 1 -${r} -${r}v-${ih}a${r} ${r} 0 0 1 ${r} -${r}Z`;
}

export const TAB_ICON_SHAPES = {
  garage: [
    {
      evenOdd: true,
      d: "M3.4 12.1 5 7.6A2.4 2.4 0 0 1 7.3 6h9.4A2.4 2.4 0 0 1 19 7.6l1.6 4.5a2.1 2.1 0 0 1 .9 1.7v3.6a1 1 0 0 1-1 1h-.7v1.1a1.3 1.3 0 0 1-1.3 1.3h-.9a1.3 1.3 0 0 1-1.3-1.3v-1.1H7.7v1.1a1.3 1.3 0 0 1-1.3 1.3h-.9a1.3 1.3 0 0 1-1.3-1.3v-1.1h-.7a1 1 0 0 1-1-1v-3.6a2.1 2.1 0 0 1 .9-1.7ZM6.2 11.5h11.6l-1.05-3.05a1 1 0 0 0-.95-.65H8.2a1 1 0 0 0-.95.65L6.2 11.5Zm.3 2.4a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm11 0a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z",
    },
  ],
  dashboard: [
    { d: roundRectPath(3.5, 12, 4.6, 8.5, 1.3) },
    { d: roundRectPath(9.7, 3.5, 4.6, 17, 1.3) },
    { d: roundRectPath(15.9, 8, 4.6, 12.5, 1.3) },
  ],
  stations: [
    {
      evenOdd: true,
      d: "M6.3 3h6.4A2.3 2.3 0 0 1 15 5.3V19h.2a.9.9 0 0 1 0 1.8H3.8a.9.9 0 0 1 0-1.8H4V5.3A2.3 2.3 0 0 1 6.3 3Zm.9 2.4a.9.9 0 0 0-.9.9v3.2c0 .5.4.9.9.9h4.6a.9.9 0 0 0 .9-.9V6.3a.9.9 0 0 0-.9-.9H7.2Z",
    },
    { stroke: 1.7, d: "M15 9.2h1.2a1.4 1.4 0 0 1 1.4 1.4v5.1a1.35 1.35 0 0 0 2.7 0V8.4l-2.1-2.6" },
  ],
} satisfies Record<string, TabIconShape[]>;

export function TabIcon({ shapes, size = 26 }: { shapes: TabIconShape[]; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {shapes.map((s, i) =>
        s.stroke ? (
          <path
            key={i}
            d={s.d}
            fill="none"
            stroke="currentColor"
            strokeWidth={s.stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path key={i} d={s.d} fill="currentColor" fillRule={s.evenOdd ? "evenodd" : undefined} />
        )
      )}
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

export function ParkingIcon({ color = "#FF9F0A", size = 18 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke={color} strokeWidth="2" />
      <path d="M9.5 17V7h3.25a3 3 0 010 6H9.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
