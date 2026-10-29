import Link from "next/link";
import type { ReactNode } from "react";

const GLASS_BUTTON_CLASS =
  "flex cursor-pointer items-center justify-center rounded-full border-[0.5px] border-white/[0.12] bg-[rgba(120,120,128,0.24)] backdrop-blur-lg backdrop-saturate-[1.8] transition-transform active:scale-90";

export function GlassIconButton({
  onClick,
  href,
  children,
  size = 40,
}: {
  onClick?: () => void;
  href?: string;
  children: ReactNode;
  size?: number;
}) {
  const style = { width: size, height: size };
  if (href) {
    return (
      <Link href={href} className={GLASS_BUTTON_CLASS} style={style}>
        {children}
      </Link>
    );
  }
  return (
    <div onClick={onClick} className={GLASS_BUTTON_CLASS} style={style}>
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
