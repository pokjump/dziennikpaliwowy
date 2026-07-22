"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { GarageTabIcon, DashboardTabIcon, StationsTabIcon } from "./icons";

export type AppTab = "garage" | "dashboard" | "stations";

const TABS: { value: AppTab; label: string; Icon: (props: { color: string }) => React.JSX.Element }[] = [
  { value: "garage", label: "Garaż", Icon: GarageTabIcon },
  { value: "dashboard", label: "Dashboard", Icon: DashboardTabIcon },
  { value: "stations", label: "Stacje", Icon: StationsTabIcon },
];

type Indicator = { left: number; width: number };

export function TabBar({ tab, onChange }: { tab: AppTab; onChange: (t: AppTab) => void }) {
  const orange = "#FF9F0A";
  const inactive = "#8E8E93";

  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [indicator, setIndicator] = useState<Indicator | null>(null);
  const [dragLeft, setDragLeft] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dragTab, setDragTab] = useState<AppTab | null>(null);

  const previewTab: AppTab = dragging && dragTab ? dragTab : tab;

  const pressRef = useRef<{ startX: number; moved: boolean; pointerId: number } | null>(null);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const activeIndex = TABS.findIndex((t) => t.value === tab);
    const el = tabRefs.current[activeIndex];
    if (!container || !el) return;
    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    setIndicator({ left: eRect.left - cRect.left, width: eRect.width });
  }, [tab]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure]);

  const nearestTab = useCallback((localCenterX: number): number => {
    const container = containerRef.current;
    if (!container) return TABS.findIndex((t) => t.value === tab);
    const cLeft = container.getBoundingClientRect().left;
    let best = 0;
    let bestDist = Infinity;
    tabRefs.current.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const center = r.left - cLeft + r.width / 2;
      const d = Math.abs(center - localCenterX);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  }, [tab]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;
    container.setPointerCapture(e.pointerId);
    pressRef.current = { startX: e.clientX, moved: false, pointerId: e.pointerId };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const press = pressRef.current;
    const container = containerRef.current;
    if (!press || !container || !indicator) return;
    const dx = e.clientX - press.startX;
    if (!press.moved && Math.abs(dx) > 4) {
      press.moved = true;
      setDragging(true);
    }
    if (!press.moved) return;

    const cRect = container.getBoundingClientRect();
    const localX = e.clientX - cRect.left;
    const minLeft = 5;
    const maxLeft = cRect.width - 5 - indicator.width;
    const left = Math.max(minLeft, Math.min(maxLeft, localX - indicator.width / 2));
    setDragLeft(left);
    setDragTab(TABS[nearestTab(left + indicator.width / 2)].value);
  };

  const endPress = (e: React.PointerEvent<HTMLDivElement>) => {
    const press = pressRef.current;
    const container = containerRef.current;
    pressRef.current = null;
    if (container?.hasPointerCapture(e.pointerId)) container.releasePointerCapture(e.pointerId);

    if (!press || !container) {
      setDragging(false);
      setDragLeft(null);
      setDragTab(null);
      return;
    }

    const cLeft = container.getBoundingClientRect().left;
    const localCenter = press.moved && dragLeft !== null && indicator ? dragLeft + indicator.width / 2 : e.clientX - cLeft;
    const target = TABS[nearestTab(localCenter)].value;

    setDragging(false);
    setDragLeft(null);
    setDragTab(null);
    if (target !== tab) onChange(target);
  };

  const rawId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gooId = `tabgoo-${rawId}`;

  const blobBackground =
    "linear-gradient(135deg, rgba(255,255,255,0.30) 0%, rgba(255,255,255,0.10) 42%, rgba(255,159,10,0.55) 100%)";

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPress}
      onPointerCancel={endPress}
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+18px)] left-1/2 z-20 flex -translate-x-1/2 touch-none select-none gap-1 rounded-full border-[0.5px] border-white/[0.14] bg-[rgba(28,28,30,0.62)] p-[5px] shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-2xl backdrop-saturate-[1.8]"
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
        <defs>
          <filter id={gooId} x="-60%" y="-100%" width="220%" height="300%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -11" />
          </filter>
        </defs>
      </svg>

      <div
        className="pointer-events-none absolute top-[5px] bottom-[5px] left-0 right-0"
        style={{ filter: `url(#${gooId})` }}
      >
        {indicator && (
          <div
            className="absolute top-0 bottom-0 rounded-full"
            style={{
              left: indicator.left,
              width: indicator.width,
              background: blobBackground,
              transition: dragging ? "none" : "left 380ms cubic-bezier(0.34,1.56,0.64,1), width 380ms cubic-bezier(0.34,1.56,0.64,1)",
            }}
          />
        )}
        {dragging && dragLeft !== null && indicator && (
          <div
            className="absolute top-0 bottom-0 rounded-full"
            style={{
              left: dragLeft,
              width: indicator.width,
              background: blobBackground,
              transform: "scale(1.05)",
            }}
          />
        )}
      </div>

      {indicator && (
        <div
          className="pointer-events-none absolute top-[5px] bottom-[5px] rounded-full border-[0.5px] border-white/[0.35]"
          style={{
            left: dragging && dragLeft !== null ? dragLeft : indicator.left,
            width: indicator.width,
            transform: dragging ? "scale(1.04)" : "scale(1)",
            transition: dragging
              ? "none"
              : "left 380ms cubic-bezier(0.34,1.56,0.64,1), width 380ms cubic-bezier(0.34,1.56,0.64,1), transform 140ms ease",
            boxShadow:
              "inset 0 1px 0.5px rgba(255,255,255,0.55), inset 0 -1px 1px rgba(0,0,0,0.18), 0 4px 14px rgba(0,0,0,0.30), 0 0 18px rgba(255,159,10,0.16)",
          }}
        >
          <div
            className="absolute inset-x-1 top-0 h-1/2 rounded-full"
            style={{
              background: "linear-gradient(to bottom, rgba(255,255,255,0.45), rgba(255,255,255,0))",
              opacity: 0.8,
            }}
          />
        </div>
      )}

      {TABS.map(({ value, label, Icon }, i) => {
        const active = previewTab === value;
        return (
          <div
            key={value}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            className="relative z-10 flex flex-col items-center gap-0.5 rounded-full px-6 py-2"
            style={{
              transition: "transform 140ms ease",
              transform: active && dragging ? "scale(1.03)" : "scale(1)",
            }}
          >
            <Icon color={active ? orange : inactive} />
            <span
              className="text-[10px] font-semibold"
              style={{ color: active ? orange : inactive, transition: "color 200ms ease" }}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
