"use client";

import { useState } from "react";

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

const R = 58;
const CX = 70;
const CY = 70;
const STROKE = 20;
const CIRC = 2 * Math.PI * R;

export function DonutChart({ segments, formatValue }: { segments: DonutSegment[]; formatValue: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = segments.reduce((s, x) => s + x.value, 0);

  if (total <= 0) {
    return <div className="py-7 text-center text-[14px] text-white/50">Brak danych</div>;
  }

  const arcs = segments
    .filter((s) => s.value > 0)
    .reduce<{ list: (DonutSegment & { dash: number; offset: number; i: number; frac: number })[]; offset: number }>(
      (acc, s, i) => {
        const frac = s.value / total;
        const dash = frac * CIRC;
        acc.list.push({ ...s, dash, offset: acc.offset, i, frac });
        return { list: acc.list, offset: acc.offset + dash };
      },
      { list: [], offset: 0 }
    ).list;

  const hovered = hover != null ? arcs.find((a) => a.i === hover) : null;

  return (
    <div className="flex items-center gap-6">
      <div className="relative shrink-0">
        <svg width={140} height={140} viewBox="0 0 140 140">
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(118,118,128,0.18)" strokeWidth={STROKE} />
          {arcs.map((a) => (
            <circle
              key={a.i}
              cx={CX}
              cy={CY}
              r={R}
              fill="none"
              stroke={a.color}
              strokeWidth={hover === a.i ? STROKE + 4 : STROKE}
              strokeDasharray={`${a.dash} ${CIRC - a.dash}`}
              strokeDashoffset={-a.offset}
              transform={`rotate(-90 ${CX} ${CY})`}
              style={{ transition: "stroke-width 0.15s ease", cursor: "pointer" }}
              onMouseEnter={() => setHover(a.i)}
              onMouseLeave={() => setHover((h) => (h === a.i ? null : h))}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-[15px] font-bold tabular-nums">{formatValue(hovered ? hovered.value : total)}</div>
          <div className="text-[10px] text-white/50">{hovered ? hovered.label : "łącznie"}</div>
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        {arcs.map((a) => (
          <div
            key={a.i}
            className="flex cursor-pointer items-center gap-2 text-[13px]"
            onMouseEnter={() => setHover(a.i)}
            onMouseLeave={() => setHover((h) => (h === a.i ? null : h))}
            style={{ opacity: hover == null || hover === a.i ? 1 : 0.4, transition: "opacity 0.15s ease" }}
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: a.color }} />
            <span className="text-white/70">{a.label}</span>
            <span className="ml-auto pl-3 font-semibold tabular-nums">{Math.round(a.frac * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
