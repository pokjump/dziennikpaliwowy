"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { GarageTabIcon, DashboardTabIcon, StationsTabIcon } from "./icons";

export type AppTab = "garage" | "dashboard" | "stations";

const TABS: { value: AppTab; label: string; Icon: (props: { color: string }) => React.JSX.Element }[] = [
  { value: "garage", label: "Garaż", Icon: GarageTabIcon },
  { value: "dashboard", label: "Dashboard", Icon: DashboardTabIcon },
  { value: "stations", label: "Stacje", Icon: StationsTabIcon },
];

const ACCENT = "#FF9F0A";
const PAD = 4;

const RIM_STYLE = {
  padding: 1,
  background:
    "linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 22%, rgba(255,255,255,0.03) 50%, rgba(255,255,255,0.1) 78%, rgba(255,255,255,0.35) 100%)",
  WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
  mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  maskComposite: "exclude",
} as const;

export function TabBar({ tab, onChange }: { tab: AppTab; onChange: (t: AppTab) => void }) {
  const barRef = useRef<HTMLDivElement>(null);
  const stretchRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ pointerId: number } | null>(null);
  const [lens, setLens] = useState<{ x: number; slot: number } | null>(null);

  const index = TABS.findIndex((t) => t.value === tab);
  const pressed = lens !== null;
  const hoverIndex = lens ? Math.round(lens.x / lens.slot) : index;

  const prevIndex = useRef(index);
  useEffect(() => {
    const distance = Math.abs(index - prevIndex.current);
    prevIndex.current = index;
    if (distance === 0) return;
    stretchRef.current?.animate(
      [
        { transform: "scale(1, 1)" },
        { transform: `scale(${1 + 0.16 * distance}, ${1 - 0.06 * distance})`, offset: 0.35 },
        { transform: "scale(1, 1)" },
      ],
      { duration: 460, easing: "cubic-bezier(0.3, 0.7, 0.4, 1)" }
    );
  }, [index]);

  const lensAt = (clientX: number) => {
    const rect = barRef.current!.getBoundingClientRect();
    const slot = (rect.width - 2 * PAD) / TABS.length;
    const x = clientX - rect.left - PAD - slot / 2;
    return { x: Math.max(0, Math.min(slot * (TABS.length - 1), x)), slot };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    barRef.current?.setPointerCapture(e.pointerId);
    press.current = { pointerId: e.pointerId };
    setLens(lensAt(e.clientX));
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (press.current?.pointerId !== e.pointerId) return;
    setLens(lensAt(e.clientX));
  };

  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (press.current?.pointerId !== e.pointerId) return;
    press.current = null;
    if (barRef.current?.hasPointerCapture(e.pointerId)) barRef.current.releasePointerCapture(e.pointerId);
    const { x, slot } = lensAt(e.clientX);
    setLens(null);
    if (e.type !== "pointerup") return;
    const target = TABS[Math.round(x / slot)].value;
    if (target !== tab) onChange(target);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, value: AppTab) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onChange(value);
    }
  };

  return (
    <div
      className="absolute left-1/2 z-20 -translate-x-1/2"
      style={{ bottom: "max(14px, calc(env(safe-area-inset-bottom) - 12px))", width: "min(calc(100% - 40px), 440px)" }}
    >
      <div
        ref={barRef}
        role="tablist"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        className="relative flex h-[62px] touch-none select-none rounded-full"
        style={{
          padding: PAD,
          WebkitTapHighlightColor: "transparent",
          background: "rgba(30,30,32,0.52)",
          backdropFilter: "blur(14px) saturate(190%)",
          WebkitBackdropFilter: "blur(14px) saturate(190%)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.45), 0 1px 3px rgba(0,0,0,0.3)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0) 55%)" }}
        />
        <div className="pointer-events-none absolute inset-0 rounded-full" style={RIM_STYLE} />

        <div
          className="pointer-events-none absolute"
          style={{
            top: PAD,
            bottom: PAD,
            left: PAD,
            width: `calc((100% - ${2 * PAD}px) / ${TABS.length})`,
            zIndex: pressed ? 2 : 0,
            transform: lens ? `translateX(${lens.x}px)` : `translateX(${index * 100}%)`,
            transition: pressed
              ? "transform 140ms cubic-bezier(0.2, 0.8, 0.2, 1)"
              : "transform var(--spring-bouncy-ms) var(--spring-bouncy)",
          }}
        >
          <div ref={stretchRef} className="h-full w-full">
            <div
              className="h-full w-full rounded-full"
              style={{
                transform: pressed ? "scale(1.14, 1.3)" : "scale(1)",
                background: pressed ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.13)",
                boxShadow: pressed
                  ? "inset 0 0 0 0.5px rgba(255,255,255,0.55), inset 0 1.5px 1px rgba(255,255,255,0.45), inset 0 -1px 1px rgba(255,255,255,0.18), 0 6px 18px rgba(0,0,0,0.35)"
                  : "inset 0 0.5px 0 rgba(255,255,255,0.18)",
                backdropFilter: pressed ? "brightness(1.12) saturate(1.4)" : "none",
                WebkitBackdropFilter: pressed ? "brightness(1.12) saturate(1.4)" : "none",
                transition:
                  "transform var(--spring-snappy-ms) var(--spring-snappy), background-color 200ms ease, box-shadow 200ms ease",
              }}
            />
          </div>
        </div>

        {TABS.map(({ value, label, Icon }, i) => {
          const active = i === hoverIndex;
          const color = active ? ACCENT : "#FFFFFF";
          return (
            <div
              key={value}
              role="tab"
              tabIndex={0}
              aria-selected={i === index}
              aria-label={label}
              onKeyDown={(e) => onKeyDown(e, value)}
              className="relative z-[1] flex flex-1 flex-col items-center justify-center gap-[1px] outline-none"
              style={{
                transform: pressed && active ? "scale(1.12)" : "scale(1)",
                transition: "transform var(--spring-snappy-ms) var(--spring-snappy)",
              }}
            >
              <Icon color={color} />
              <span className="text-[10px] font-semibold leading-[12px] tracking-[0.1px]" style={{ color, transition: "color 150ms ease" }}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
