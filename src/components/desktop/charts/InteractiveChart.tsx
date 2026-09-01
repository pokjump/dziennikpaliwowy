"use client";

import { useState } from "react";

export interface ChartPoint {
  label: string;
  value: number | null;
}

const WIDTH = 600;
const PAD_TOP = 22;
const PAD_BOTTOM = 22;

export function InteractiveChart({
  points,
  color,
  type = "bar",
  formatValue = (v: number) => String(v),
  height = 190,
  maxLabels = 12,
}: {
  points: ChartPoint[];
  color: string;
  type?: "bar" | "line";
  formatValue?: (v: number) => string;
  height?: number;
  maxLabels?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const n = points.length;

  if (n === 0) {
    return <div className="py-7 text-center text-[14px] text-white/50">Brak danych</div>;
  }

  const definedValues = points.map((p) => p.value).filter((v): v is number => v != null);
  if (type === "line" && definedValues.length < 2) {
    return <div className="py-7 text-center text-[14px] text-white/50">Za mało danych</div>;
  }

  const max = Math.max(...(definedValues.length ? definedValues : [0]), type === "bar" ? 1 : -Infinity);
  const min = type === "line" ? Math.min(...definedValues, 0) : 0;
  const range = max - min || 1;
  const plotH = height - PAD_TOP - PAD_BOTTOM;
  const colWidth = WIDTH / n;

  const xAt = (i: number) => colWidth * i + colWidth / 2;
  const yAt = (v: number) => PAD_TOP + plotH - ((v - min) / range) * plotH;

  const linePoints = points
    .map((p, i) => (p.value != null ? { x: xAt(i), y: yAt(p.value), i } : null))
    .filter((p): p is { x: number; y: number; i: number } => p !== null);

  const hovered = hover != null ? points[hover] : null;
  const hoveredX = hover != null ? xAt(hover) : 0;
  const labelStride = Math.max(1, Math.ceil(n / maxLabels));

  return (
    <div className="relative pt-7">
      <svg viewBox={`0 0 ${WIDTH} ${height}`} width="100%" height={height} style={{ overflow: "visible", display: "block" }}>
        {type === "bar" &&
          points.map((p, i) => {
            const v = p.value ?? 0;
            const barW = colWidth * 0.55;
            const barH = Math.max((v / max) * plotH, v > 0 ? 3 : 1);
            const x = xAt(i) - barW / 2;
            const y = PAD_TOP + plotH - barH;
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={3}
                fill={v > 0 ? color : "rgba(118,118,128,0.25)"}
                opacity={hover == null || hover === i ? 1 : 0.45}
                style={{ transition: "opacity 0.15s ease" }}
              />
            );
          })}

        {type === "line" && (
          <>
            <polyline
              points={linePoints.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none"
              stroke={color}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {linePoints.map((p) => (
              <circle key={p.i} cx={p.x} cy={p.y} r={hover === p.i ? 5 : 3} fill={color} style={{ transition: "r 0.15s ease" }} />
            ))}
          </>
        )}

        {hover != null && (
          <line x1={hoveredX} x2={hoveredX} y1={PAD_TOP} y2={PAD_TOP + plotH} stroke="rgba(255,255,255,0.12)" strokeWidth={1} />
        )}

        {points.map((_, i) => (
          <rect
            key={`hit-${i}`}
            x={colWidth * i}
            y={0}
            width={colWidth}
            height={height}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover((h) => (h === i ? null : h))}
            style={{ cursor: "crosshair" }}
          />
        ))}
      </svg>

      <div className="mt-1 flex" style={{ width: "100%" }}>
        {points.map((p, i) => (
          <div key={i} className="flex-1 text-center text-[9px] text-white/40">
            {i % labelStride === 0 ? p.label : ""}
          </div>
        ))}
      </div>

      {hovered && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-white/10 bg-[#1c1c1e] px-2.5 py-1.5 text-[12px] shadow-[0_4px_16px_rgba(0,0,0,0.4)]"
          style={{ left: `${(hoveredX / WIDTH) * 100}%` }}
        >
          <div className="whitespace-nowrap font-semibold text-white">{hovered.value != null ? formatValue(hovered.value) : "—"}</div>
          <div className="whitespace-nowrap text-[10px] text-white/50">{hovered.label}</div>
        </div>
      )}
    </div>
  );
}
