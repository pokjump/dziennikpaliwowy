import { usePresence, useRetained } from "@/lib/usePresence";
import { CheckIcon, CloseIcon } from "./icons";

const EXIT_MS = 260;

export interface ToastState {
  message: string;
  type?: "success" | "error";
}

export function Toast({ toast: current }: { toast: ToastState | null }) {
  const { present, exiting } = usePresence(current !== null, EXIT_MS);
  const toast = useRetained(current, current !== null);
  if (!present || !toast) return null;
  const isError = toast.type === "error";
  return (
    <div className="pointer-events-none fixed left-1/2 top-16 z-[90] -translate-x-1/2">
      <div
        key={toast.message}
        className="flex items-center gap-2 whitespace-nowrap rounded-full border-[0.5px] border-white/10 bg-[rgba(44,44,46,0.9)] px-[18px] py-[10px] shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-2xl backdrop-saturate-[1.8]"
        style={{
          animation: exiting
            ? `toastout ${EXIT_MS}ms cubic-bezier(0.4,0,1,1) forwards`
            : "toastin var(--spring-bouncy-ms) var(--spring-bouncy)",
        }}
      >
        {isError ? <CloseIcon color="#FF453A" size={14} /> : <CheckIcon size={14} />}
        <span className="text-[13px] font-semibold text-white">{toast.message}</span>
      </div>
    </div>
  );
}
