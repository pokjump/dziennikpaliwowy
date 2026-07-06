import { cn } from "@/lib/utils";
import type { ReactNode, CSSProperties } from "react";

export function GlassCard({
  children,
  className,
  style,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-[22px] border-[0.5px] border-white/[0.08] bg-[rgba(28,28,30,0.72)] backdrop-blur-xl backdrop-saturate-[1.8]",
        onClick && "cursor-pointer active:bg-white/[0.04]",
        className
      )}
      style={style}
    >
      {children}
    </div>
  );
}
