import type { ReactNode } from "react";

export function GlassIconButton({
  onClick,
  children,
  size = 40,
}: {
  onClick: () => void;
  children: ReactNode;
  size?: number;
}) {
  return (
    <div
      onClick={onClick}
      className="flex cursor-pointer items-center justify-center rounded-full border-[0.5px] border-white/[0.12] bg-[rgba(120,120,128,0.24)] backdrop-blur-lg backdrop-saturate-[1.8] transition-transform active:scale-90"
      style={{ width: size, height: size }}
    >
      {children}
    </div>
  );
}

export function LargeTitleHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between px-5 pb-3.5 pt-4">
      <div className="text-[34px] font-bold leading-[41px] tracking-[0.37px]">{title}</div>
      {action}
    </div>
  );
}
