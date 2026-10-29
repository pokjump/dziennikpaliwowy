"use client";

import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { useRetained } from "@/lib/usePresence";

const PARALLAX = 0.3;
const DIM = 0.2;
const EDGE = 16;
const POP_DISTANCE = 0.35;
const FLICK = 0.5;

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const cssDurationMs = (name: string, fallback: number) => {
  const value = cssVar(name);
  const n = parseFloat(value);
  if (Number.isNaN(n)) return fallback;
  return value.endsWith("ms") ? n : value.endsWith("s") ? n * 1000 : n;
};

export function NavStack({ root, top, onPop }: { root: ReactNode; top: ReactNode; onPop: () => void }) {
  const pushed = top !== null && top !== undefined && top !== false;
  const shownTop = useRetained(top, pushed);
  const [topMounted, setTopMounted] = useState(pushed);
  if (pushed && !topMounted) setTopMounted(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const animations = useRef<Animation[]>([]);
  const firstRun = useRef(true);
  const exiting = useRef(false);
  const poppedByGesture = useRef(false);
  const gesture = useRef<{ startX: number; lastX: number; lastT: number; velocity: number } | null>(null);

  const width = () => containerRef.current?.offsetWidth || window.innerWidth;

  const transforms = (p: number) => ({
    root: `translateX(${-PARALLAX * width() * p}px)`,
    top: `translateX(${(1 - p) * width()}px)`,
    dim: String(DIM * p),
  });

  const setPose = (p: number) => {
    const t = transforms(p);
    if (rootRef.current) {
      rootRef.current.style.transform = p === 0 ? "" : t.root;
      rootRef.current.style.visibility = p === 1 ? "hidden" : "";
    }
    if (dimRef.current) dimRef.current.style.opacity = t.dim;
    if (topRef.current) topRef.current.style.transform = t.top;
  };

  const currentProgress = () => {
    if (!topRef.current) return 0;
    const x = new DOMMatrixReadOnly(getComputedStyle(topRef.current).transform).m41;
    return Math.min(1, Math.max(0, 1 - x / width()));
  };

  const stopAnimations = () => {
    for (const a of animations.current) {
      try {
        a.commitStyles();
      } catch {
      }
      a.cancel();
    }
    animations.current = [];
  };

  const animatePose = (from: number, to: number, onDone?: () => void) => {
    stopAnimations();
    if (rootRef.current) rootRef.current.style.visibility = "";
    const a = transforms(from);
    const b = transforms(to);
    const options: KeyframeAnimationOptions = {
      duration: cssDurationMs("--spring-smooth-ms", 500),
      easing: cssVar("--spring-smooth") || "cubic-bezier(0.32,0.72,0,1)",
      fill: "forwards",
    };
    const running = [
      rootRef.current?.animate([{ transform: a.root }, { transform: b.root }], options),
      dimRef.current?.animate([{ opacity: a.dim }, { opacity: b.dim }], options),
      topRef.current?.animate([{ transform: a.top }, { transform: b.top }], options),
    ].filter((x): x is Animation => !!x);
    animations.current = running;
    running[0]?.finished
      .then(() => {
        animations.current = [];
        running.forEach((x) => x.cancel());
        setPose(to);
        onDone?.();
      })
      .catch(() => {
      });
  };

  useLayoutEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      setPose(pushed ? 1 : 0);
      return;
    }
    if (pushed) {
      const from = exiting.current ? currentProgress() : 0;
      exiting.current = false;
      setPose(from);
      animatePose(from, 1);
      return;
    }
    if (poppedByGesture.current) {
      poppedByGesture.current = false;
      setPose(0);
      setTopMounted(false);
      return;
    }
    exiting.current = true;
    animatePose(currentProgress(), 0, () => {
      exiting.current = false;
      setTopMounted(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushed]);

  const onEdgeDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pushed) return;
    stopAnimations();
    if (rootRef.current) rootRef.current.style.visibility = "";
    gesture.current = { startX: e.clientX, lastX: e.clientX, lastT: e.timeStamp, velocity: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onEdgeMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    const dt = e.timeStamp - g.lastT;
    if (dt > 0) g.velocity = (e.clientX - g.lastX) / dt;
    g.lastX = e.clientX;
    g.lastT = e.timeStamp;
    setPose(1 - Math.max(0, e.clientX - g.startX) / width());
  };

  const onEdgeEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    const dx = Math.max(0, e.clientX - g.startX);
    const velocity = e.timeStamp - g.lastT > 100 ? 0 : g.velocity;
    const progress = 1 - dx / width();
    if (e.type === "pointerup" && (dx > width() * POP_DISTANCE || velocity > FLICK)) {
      animatePose(progress, 0, () => {
        poppedByGesture.current = true;
        onPop();
      });
    } else {
      animatePose(progress, 1);
    }
  };

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      <div ref={rootRef} className="absolute inset-0">
        {root}
      </div>
      <div ref={dimRef} className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 0 }} />
      {topMounted && (
        <div ref={topRef} className="absolute inset-0 z-10 shadow-[-12px_0_32px_rgba(0,0,0,0.45)]">
          {shownTop}
          <div
            onPointerDown={onEdgeDown}
            onPointerMove={onEdgeMove}
            onPointerUp={onEdgeEnd}
            onPointerCancel={onEdgeEnd}
            className="absolute inset-y-0 left-0 z-30 touch-none"
            style={{ width: EDGE }}
          />
        </div>
      )}
    </div>
  );
}
