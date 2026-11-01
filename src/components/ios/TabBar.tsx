"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { TAB_ICON_SHAPES, TabIcon, type TabIconShape } from "./icons";
import {
  BAR_HEIGHT,
  FIRST_TAB_CENTER,
  PILL_HEIGHT,
  PILL_INSET,
  PILL_WIDTH,
  TabBarMotion,
  barWidth,
  tabCenters,
  type MotionFrame,
} from "./liquid/tabBarMotion";
import { LensRenderer } from "./liquid/LensRenderer";

export type AppTab = "garage" | "dashboard" | "stations";

const TABS: { value: AppTab; label: string; shapes: TabIconShape[] }[] = [
  { value: "garage", label: "Garaż", shapes: TAB_ICON_SHAPES.garage },
  { value: "dashboard", label: "Dashboard", shapes: TAB_ICON_SHAPES.dashboard },
  { value: "stations", label: "Stacje", shapes: TAB_ICON_SHAPES.stations },
];

const ACCENT_RGB: [number, number, number] = [1, 159 / 255, 10 / 255];
const MARGIN_X = 28;
const MARGIN_Y = 20;
const SPAN = `(100% - ${2 * FIRST_TAB_CENTER}px)`;

const centerCalc = (i: number) => `calc(${FIRST_TAB_CENTER}px + ${SPAN} * ${i / (TABS.length - 1)})`;

const RIM_STYLE = {
  padding: 1,
  background:
    "linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 22%, rgba(255,255,255,0.03) 50%, rgba(255,255,255,0.1) 78%, rgba(255,255,255,0.35) 100%)",
  WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
  mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  maskComposite: "exclude",
} as const;

const n2 = (v: number) => v.toFixed(2);

function lensHolePath(frame: MotionFrame, width: number) {
  const { tx, ty, sx, sy } = frame.bar;
  const { cx, cy, hw, hh, r } = frame.lens;
  const c = { x: width / 2, y: BAR_HEIGHT / 2 };
  const lx = c.x + (cx - c.x - tx) / sx;
  const ly = c.y + (cy - c.y - ty) / sy;
  const w2 = hw / sx;
  const h2 = hh / sy;
  const rx = Math.min(r / sx, w2);
  const ry = Math.min(r / sy, h2);
  const x0 = lx - w2;
  const x1 = lx + w2;
  const y0 = ly - h2;
  const y1 = ly + h2;
  const outer = `M-200 -200H${n2(width + 200)}V${BAR_HEIGHT + 200}H-200Z`;
  const arc = `A${n2(rx)} ${n2(ry)} 0 0 1`;
  const inner =
    `M${n2(x0 + rx)} ${n2(y0)}H${n2(x1 - rx)}${arc} ${n2(x1)} ${n2(y0 + ry)}V${n2(y1 - ry)}` +
    `${arc} ${n2(x1 - rx)} ${n2(y1)}H${n2(x0 + rx)}${arc} ${n2(x0)} ${n2(y1 - ry)}V${n2(y0 + ry)}` +
    `${arc} ${n2(x0 + rx)} ${n2(y0)}Z`;
  return `path(evenodd, "${outer} ${inner}")`;
}

export function TabBar({ tab, onChange }: { tab: AppTab; onChange: (t: AppTab) => void }) {
  const index = Math.max(0, TABS.findIndex((t) => t.value === tab));

  const rootRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const lensBackdropRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  const engineRef = useRef<TabBarMotion | null>(null);
  const rendererRef = useRef<LensRenderer | null>(null);
  const widthRef = useRef(0);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);
  const pointerRef = useRef<number | null>(null);
  const expectedIndexRef = useRef(index);
  const sceneDirtyRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const onChangeRef = useRef(onChange);
  const indexRef = useRef(index);
  const sceneRebuildRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
    indexRef.current = index;
  });

  useEffect(() => {
    const root = rootRef.current;
    const visual = visualRef.current;
    const canvas = canvasRef.current;
    if (!root || !visual || !canvas) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = reduced.matches;
    const onReduced = () => (reducedMotionRef.current = reduced.matches);
    reduced.addEventListener("change", onReduced);

    widthRef.current = visual.offsetWidth;
    engineRef.current = new TabBarMotion(widthRef.current, TABS.length, indexRef.current);
    rendererRef.current = LensRenderer.create(canvas);

    const buildScene = () => {
      const renderer = rendererRef.current;
      const engine = engineRef.current;
      if (!renderer || !engine) return;
      if (engine.isActive) {
        sceneDirtyRef.current = true;
        return;
      }
      sceneDirtyRef.current = false;
      const width = visual.offsetWidth;
      const base = visual.getBoundingClientRect();
      const items = TABS.map((t, i) => {
        const el = itemRefs.current[i];
        const icon = el?.querySelector("svg")?.getBoundingClientRect();
        const label = el?.querySelector<HTMLElement>("[data-label]");
        const baseline = el?.querySelector<HTMLElement>("[data-baseline]")?.getBoundingClientRect();
        if (!el || !icon || !label || !baseline) return null;
        const lr = label.getBoundingClientRect();
        const cs = getComputedStyle(label);
        return {
          shapes: t.shapes,
          text: t.label,
          icon: { x: icon.left - base.left, y: icon.top - base.top, w: icon.width, h: icon.height },
          labelX: (lr.left + lr.right) / 2 - base.left,
          baseline: baseline.top - base.top,
          font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`,
          letterSpacing: cs.letterSpacing,
        };
      });
      renderer.setScene({
        width,
        height: BAR_HEIGHT,
        marginX: MARGIN_X,
        marginY: MARGIN_Y,
        dpr: Math.min(3, window.devicePixelRatio || 1),
        itemCenters: tabCenters(width, TABS.length),
        tint: ACCENT_RGB,
        drawItems: (ctx, scale) => {
          ctx.fillStyle = "#fff";
          ctx.strokeStyle = "#fff";
          for (const item of items) {
            if (!item) continue;
            ctx.setTransform((scale * item.icon.w) / 24, 0, 0, (scale * item.icon.h) / 24, scale * item.icon.x, scale * item.icon.y);
            for (const shape of item.shapes) {
              const path = new Path2D(shape.d);
              if (shape.stroke) {
                ctx.lineWidth = shape.stroke;
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.stroke(path);
              } else {
                ctx.fill(path, shape.evenOdd ? "evenodd" : "nonzero");
              }
            }
            ctx.setTransform(scale, 0, 0, scale, 0, 0);
            ctx.font = item.font;
            if ("letterSpacing" in ctx && item.letterSpacing !== "normal") {
              (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = item.letterSpacing;
            }
            ctx.textAlign = "center";
            ctx.textBaseline = "alphabetic";
            ctx.fillText(item.text, item.labelX, item.baseline);
          }
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        },
      });
    };
    buildScene();

    const observer = new ResizeObserver(() => {
      const width = visual.offsetWidth;
      if (width === widthRef.current) return;
      widthRef.current = width;
      engineRef.current?.setLayout(width, TABS.length);
      buildScene();
    });
    observer.observe(visual);

    const dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    dprQuery.addEventListener("change", buildScene);
    document.fonts?.ready.then(buildScene);
    sceneRebuildRef.current = buildScene;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      rendererRef.current = null;
    };
    const onContextRestored = () => {
      rendererRef.current = LensRenderer.create(canvas);
      buildScene();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      observer.disconnect();
      reduced.removeEventListener("change", onReduced);
      dprQuery.removeEventListener("change", buildScene);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      rendererRef.current?.dispose();
      rendererRef.current = null;
      engineRef.current = null;
      sceneRebuildRef.current = null;
    };
  }, []);

  const applyFrame = (frame: MotionFrame) => {
    const root = rootRef.current;
    const visual = visualRef.current;
    const backdrop = backdropRef.current;
    const lens = lensBackdropRef.current;
    const pill = pillRef.current;
    const canvas = canvasRef.current;
    if (!root || !visual || !backdrop || !lens || !pill || !canvas) return;
    const renderer = rendererRef.current;

    if (!frame.active) {
      visual.style.transform = "";
      backdrop.style.transform = "";
      visual.style.clipPath = "";
      lens.style.opacity = "0";
      lens.style.visibility = "hidden";
      pill.style.opacity = "";
      canvas.style.visibility = "hidden";
      renderer?.clear();
      delete root.dataset.lens;
      if (sceneDirtyRef.current) sceneRebuildRef.current?.();
      return;
    }

    const { tx, ty, sx, sy } = frame.bar;
    const transform = `translate(${n2(tx)}px, ${n2(ty)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    visual.style.transform = transform;
    backdrop.style.transform = transform;
    pill.style.opacity = "0";

    const { cx, cy, hw, hh, r } = frame.lens;
    lens.style.visibility = "visible";
    lens.style.opacity = String(Math.min(1, frame.lift));
    lens.style.transform = `translate(${n2(cx - hw)}px, ${n2(cy - hh)}px)`;
    lens.style.width = `${n2(2 * hw)}px`;
    lens.style.height = `${n2(2 * hh)}px`;
    lens.style.borderRadius = `${n2(r)}px`;

    if (renderer) {
      root.dataset.lens = "on";
      visual.style.clipPath = lensHolePath(frame, widthRef.current);
      lens.style.zIndex = "";
      lens.style.background = "";
      lens.style.boxShadow = "";
      renderer.draw(frame);
      canvas.style.visibility = "visible";
    } else {
      delete root.dataset.lens;
      visual.style.clipPath = "";
      canvas.style.visibility = "hidden";
      lens.style.zIndex = "2";
      lens.style.background = "rgba(255,255,255,0.08)";
      lens.style.boxShadow = "inset 0 0 0 0.5px rgba(255,255,255,0.5), 0 6px 18px rgba(0,0,0,0.35)";
    }
  };

  const tick = (now: number) => {
    const engine = engineRef.current;
    if (!engine) {
      rafRef.current = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (now - lastTimeRef.current) / 1000));
    lastTimeRef.current = now;
    const frame = engine.step(dt);
    applyFrame(frame);
    rafRef.current = frame.active ? requestAnimationFrame(tick) : 0;
  };

  const ensureLoop = () => {
    if (rafRef.current) return;
    lastTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const animate = expectedIndexRef.current !== index && !reducedMotionRef.current;
    expectedIndexRef.current = index;
    engine.setSelected(index, animate);
    if (engine.isActive) ensureLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const localPoint = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = rootRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const tabAt = (x: number) => {
    const centers = tabCenters(widthRef.current || rootRef.current!.offsetWidth, TABS.length);
    let best = 0;
    centers.forEach((c, i) => {
      if (Math.abs(x - c) < Math.abs(x - centers[best])) best = i;
    });
    return best;
  };

  const select = (i: number) => {
    expectedIndexRef.current = i;
    if (i !== indexRef.current) onChangeRef.current(TABS[i].value);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerRef.current !== null || (e.pointerType === "mouse" && e.button !== 0)) return;
    pointerRef.current = e.pointerId;
    rootRef.current?.setPointerCapture(e.pointerId);
    const engine = engineRef.current;
    if (!engine || reducedMotionRef.current) return;
    const { x, y } = localPoint(e);
    engine.pointerDown(x, y);
    ensureLoop();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerRef.current !== e.pointerId) return;
    const { x, y } = localPoint(e);
    engineRef.current?.pointerMove(x, y);
  };

  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerRef.current !== e.pointerId) return;
    pointerRef.current = null;
    if (rootRef.current?.hasPointerCapture(e.pointerId)) rootRef.current.releasePointerCapture(e.pointerId);
    const cancelled = e.type !== "pointerup";
    const engine = engineRef.current;
    if (!engine || reducedMotionRef.current) {
      if (!cancelled) select(tabAt(localPoint(e).x));
      return;
    }
    const chosen = engine.pointerUp(cancelled);
    ensureLoop();
    if (!cancelled) select(chosen);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, i: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (i !== indexRef.current) onChangeRef.current(TABS[i].value);
    }
  };

  return (
    <div
      ref={rootRef}
      role="tablist"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      onContextMenu={(e) => e.preventDefault()}
      className="liquid-tabbar absolute left-1/2 z-20 -translate-x-1/2 touch-none select-none"
      style={{
        bottom: "max(14px, calc(env(safe-area-inset-bottom) - 12px))",
        width: `min(calc(100% - 40px), ${barWidth(TABS.length)}px)`,
        height: BAR_HEIGHT,
        WebkitTapHighlightColor: "transparent",
        WebkitTouchCallout: "none",
      }}
    >
      <div
        ref={backdropRef}
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          backdropFilter: "blur(14px) saturate(190%)",
          WebkitBackdropFilter: "blur(14px) saturate(190%)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.45), 0 1px 3px rgba(0,0,0,0.3)",
        }}
      />
      <div
        ref={lensBackdropRef}
        className="pointer-events-none absolute left-0 top-0"
        style={{
          opacity: 0,
          visibility: "hidden",
          backdropFilter: "blur(10px) saturate(180%) brightness(1.25)",
          WebkitBackdropFilter: "blur(10px) saturate(180%) brightness(1.25)",
        }}
      />
      <div
        ref={visualRef}
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{ background: "rgba(30,30,32,0.52)" }}
      >
        <div
          className="absolute inset-0 rounded-full"
          style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0) 55%)" }}
        />
        <div className="absolute inset-0 rounded-full" style={RIM_STYLE} />

        <div
          ref={pillRef}
          className="absolute rounded-full"
          style={{
            top: (BAR_HEIGHT - PILL_HEIGHT) / 2,
            height: PILL_HEIGHT,
            width: PILL_WIDTH,
            left: `calc(${PILL_INSET}px + ${SPAN} * ${index / (TABS.length - 1)})`,
            background: "rgba(255,255,255,0.13)",
            boxShadow: "inset 0 0.5px 0 rgba(255,255,255,0.18)",
          }}
        />

        {TABS.map(({ value, label, shapes }, i) => (
          <div
            key={value}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            role="tab"
            tabIndex={0}
            aria-selected={i === index}
            aria-label={label}
            data-selected={i === index}
            onKeyDown={(e) => onKeyDown(e, i)}
            className="liquid-tab absolute top-0 flex h-full flex-col items-center justify-center gap-[1px] outline-none"
            style={{ left: centerCalc(i), width: PILL_WIDTH, marginLeft: -PILL_WIDTH / 2 }}
          >
            <TabIcon shapes={shapes} />
            <span data-label className="text-[10px] font-semibold leading-[12px] tracking-[0.1px]">
              {label}
              <span data-baseline aria-hidden className="inline-block h-0 w-0 align-baseline" />
            </span>
          </div>
        ))}
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          left: -MARGIN_X,
          top: -MARGIN_Y,
          width: `calc(100% + ${2 * MARGIN_X}px)`,
          height: BAR_HEIGHT + 2 * MARGIN_Y,
          visibility: "hidden",
        }}
      />
    </div>
  );
}
