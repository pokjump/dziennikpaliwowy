import type { ReactNode } from "react";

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
  if (!open) return null;
  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/50"
        style={{ animation: "fadein 0.3s ease" }}
      />
      <div
        className="fixed inset-x-0 bottom-0 z-50 flex max-h-[88%] flex-col rounded-t-[38px] border-t-[0.5px] border-white/[0.14] bg-[rgba(28,28,30,0.92)] backdrop-blur-2xl backdrop-saturate-[1.8] shadow-[0_-12px_48px_rgba(0,0,0,0.55)]"
        style={{ animation: "sheetup 0.5s cubic-bezier(0.34,1.2,0.42,1)" }}
      >
        <div className="flex justify-center pt-2.5">
          <div className="h-[5px] w-9 rounded-full bg-white/25" />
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
