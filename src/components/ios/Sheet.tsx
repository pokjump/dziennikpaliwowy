"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { usePresence, useRetained } from "@/lib/usePresence";

const FLICK_VELOCITY = 0.8;
const CLOSE_MS = 280;
const EXIT_MS = 340;
const EASE = "cubic-bezier(0.32,0.72,0,1)";

export function Sheet({
  open,
  title,
  primaryLabel,
  onPrimary,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  primaryLabel?: string;
  onPrimary?: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [closing, setClosing] = useState(false);
  const [cardHeight, setCardHeight] = useState(1);
  const cardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startY: number; lastY: number; lastT: number; velocity: number } | null>(null);

  const { present, exiting } = usePresence(open, EXIT_MS);
  const shownTitle = useRetained(title, open);
  const shownPrimaryLabel = useRetained(primaryLabel, open);
  const shownChildren = useRetained(children, open);

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDragY(0);
      setClosing(false);
    }
  }
  const animateExit = exiting && !closing;

  const onGrabberDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (closing) return;
    drag.current = { startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, velocity: 0 };
    setCardHeight(cardRef.current?.offsetHeight || 1);
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onGrabberMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.velocity = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    setDragY(Math.max(0, e.clientY - d.startY));
  };

  const onGrabberEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!d) return;

    const dy = Math.max(0, e.clientY - d.startY);
    const velocity = e.timeStamp - d.lastT > 100 ? 0 : d.velocity;
    const dismiss = e.type === "pointerup" && (dy > cardHeight / 2 || (dy > 0 && velocity > FLICK_VELOCITY));
    if (!dismiss) {
      setDragY(0);
      return;
    }
    setClosing(true);
    setDragY(cardHeight);
    setTimeout(onClose, CLOSE_MS);
  };

  if (!present) return null;
  return (
    <>
      <div
        onClick={exiting ? undefined : onClose}
        className="fixed inset-0 z-40 bg-black/50"
        style={{
          animation: animateExit ? `fadeout ${EXIT_MS}ms ease forwards` : "fadein 0.35s ease",
          opacity: 1 - Math.min(1, dragY / cardHeight),
          transition: dragging ? "none" : `opacity ${closing ? CLOSE_MS : 400}ms ${EASE}`,
        }}
      />
      <div
        className="fixed inset-0 z-50 flex flex-col justify-end"
        style={{
          animation: animateExit
            ? `sheetdown ${EXIT_MS}ms ${EASE} forwards`
            : "sheetup var(--spring-smooth-ms) var(--spring-smooth)",
          pointerEvents: "none",
        }}
      >
        <div
          ref={cardRef}
          className="pointer-events-auto flex max-h-[88%] flex-col rounded-t-[38px] border-t-[0.5px] border-white/[0.14] bg-[rgba(28,28,30,0.92)] backdrop-blur-2xl backdrop-saturate-[1.8] shadow-[0_-12px_48px_rgba(0,0,0,0.55)]"
          style={{
            transform: `translateY(${dragY}px)`,
            transition: dragging ? "none" : `transform ${closing ? CLOSE_MS : 400}ms ${EASE}`,
            pointerEvents: exiting ? "none" : undefined,
          }}
        >
          <div
            onPointerDown={onGrabberDown}
            onPointerMove={onGrabberMove}
            onPointerUp={onGrabberEnd}
            onPointerCancel={onGrabberEnd}
            className="relative z-10 -mb-2 flex cursor-grab touch-none justify-center pb-3 pt-2.5 active:cursor-grabbing"
            style={{ WebkitTapHighlightColor: "transparent" }}
          >
            <div
              className="h-[5px] w-9 rounded-full"
              style={{
                backgroundColor: dragging ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.25)",
                transition: dragging ? "none" : "background-color 0.3s ease",
              }}
            />
          </div>
          <div className="flex items-center justify-between px-5 pb-1.5 pt-3">
            <div onClick={onClose} className="min-w-[60px] cursor-pointer text-[16px] text-[#FF9F0A] active:opacity-60">
              Anuluj
            </div>
            <div className="text-[16px] font-semibold">{shownTitle}</div>
            <div
              onClick={shownPrimaryLabel ? onPrimary : undefined}
              className="min-w-[60px] cursor-pointer text-right text-[16px] font-bold text-[#FF9F0A] active:opacity-60"
            >
              {shownPrimaryLabel || ""}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pb-12 pt-2.5">{shownChildren}</div>
        </div>
      </div>
    </>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return <div className="mt-3 px-1.5 text-[13px] text-[#FF453A]">{message}</div>;
}

export function ActionSheetItem({
  label,
  color = "#FFFFFF",
  onClick,
  hasBorder = false,
}: {
  label: string;
  color?: string;
  onClick: () => void;
  hasBorder?: boolean;
}) {
  return (
    <div
      onClick={onClick}
      className="cursor-pointer py-[15px] text-center text-[17px] font-medium active:bg-white/5"
      style={{ color, borderTop: hasBorder ? "0.5px solid rgba(84,84,88,0.5)" : "none" }}
    >
      {label}
    </div>
  );
}
