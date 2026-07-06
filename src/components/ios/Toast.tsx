import { CheckIcon, CloseIcon } from "./icons";

export interface ToastState {
  message: string;
  type?: "success" | "error";
}

export function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  const isError = toast.type === "error";
  return (
    <div
      className="fixed left-1/2 top-16 z-[90] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border-[0.5px] border-white/10 bg-[rgba(44,44,46,0.9)] px-[18px] py-[10px] shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-2xl backdrop-saturate-[1.8]"
      style={{ animation: "toastin 0.45s cubic-bezier(0.34,1.3,0.5,1)" }}
    >
      {isError ? <CloseIcon color="#FF453A" size={14} /> : <CheckIcon size={14} />}
      <span className="text-[13px] font-semibold text-white">{toast.message}</span>
    </div>
  );
}
