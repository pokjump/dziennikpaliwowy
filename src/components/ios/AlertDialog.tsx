import { usePresence, useRetained } from "@/lib/usePresence";

const EXIT_MS = 200;

export interface AlertState {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export function AlertDialog({ alert: current, onCancel }: { alert: AlertState | null; onCancel: () => void }) {
  const { present, exiting } = usePresence(current !== null, EXIT_MS);
  const alert = useRetained(current, current !== null);
  if (!present || !alert) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45"
      style={{
        animation: exiting ? `fadeout ${EXIT_MS}ms ease forwards` : "fadein 0.25s ease",
        pointerEvents: exiting ? "none" : undefined,
      }}
    >
      <div
        className="w-[272px] overflow-hidden rounded-2xl bg-[rgba(44,44,46,0.92)] backdrop-blur-2xl backdrop-saturate-[1.8]"
        style={{ animation: "alertin var(--spring-snappy-ms) var(--spring-snappy)" }}
      >
        <div className="px-4 pb-4 pt-[19px] text-center">
          <div className="text-[16px] font-semibold">{alert.title}</div>
          <div className="mt-[5px] text-[13px] leading-[17px] text-white/70">{alert.message}</div>
        </div>
        <div className="h-px bg-white/[0.15]" />
        <div className="flex">
          <div
            onClick={onCancel}
            className="flex-1 cursor-pointer py-3 text-center text-[16px] text-[#FF9F0A] active:bg-white/5"
          >
            {alert.cancelLabel ?? "Anuluj"}
          </div>
          <div className="w-px bg-white/[0.15]" />
          <div
            onClick={alert.onConfirm}
            className="flex-1 cursor-pointer py-3 text-center text-[16px] font-semibold active:bg-white/5"
            style={{ color: alert.destructive === false ? "#FF9F0A" : "#FF453A" }}
          >
            {alert.confirmLabel}
          </div>
        </div>
      </div>
    </div>
  );
}
