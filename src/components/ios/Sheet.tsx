"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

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
  const startY = useRef<number | null>(null);

  const onGrabberDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    startY.current = e.clientY;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onGrabberMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (startY.current === null) return;
    const dy = e.clientY - startY.current;
    const max = dy > 0 ? 140 : 22;
    const damped = Math.sign(dy) * max * (1 - Math.exp(-Math.abs(dy) / 90));
    setDragY(damped);
  };

  const onGrabberEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    startY.current = null;
    setDragging(false);
    setDragY(0);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  if (!open) return null;
  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/50"
        style={{ animation: "fadein 0.3s ease" }}
      />
      <div
        className="fixed inset-0 z-50 flex flex-col justify-end"
        style={{ animation: "sheetup 0.5s cubic-bezier(0.34,1.2,0.42,1)", pointerEvents: "none" }}
      >
        <div
          className="pointer-events-auto flex max-h-[88%] flex-col rounded-t-[38px] border-t-[0.5px] border-white/[0.14] bg-[rgba(28,28,30,0.92)] backdrop-blur-2xl backdrop-saturate-[1.8] shadow-[0_-12px_48px_rgba(0,0,0,0.55)]"
          style={{
            transform: `translateY(${dragY}px)`,
            transition: dragging ? "none" : "transform 0.55s cubic-bezier(0.34,1.56,0.64,1)",
          }}
        >
          <div
            onPointerDown={onGrabberDown}
            onPointerMove={onGrabberMove}
            onPointerUp={onGrabberEnd}
            onPointerCancel={onGrabberEnd}
            className="flex cursor-grab touch-none justify-center pb-1 pt-2.5 active:cursor-grabbing"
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
            <div className="text-[16px] font-semibold">{title}</div>
            <div
              onClick={primaryLabel ? onPrimary : undefined}
              className="min-w-[60px] cursor-pointer text-right text-[16px] font-bold text-[#FF9F0A] active:opacity-60"
            >
              {primaryLabel || ""}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pb-12 pt-2.5">{children}</div>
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
