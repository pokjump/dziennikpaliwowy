import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function GroupedList({ header, children }: { header?: string; children: ReactNode }) {
  return (
    <div>
      {header && (
        <div className="px-9 pb-1.5 pt-2 text-[13px] font-medium uppercase tracking-[-0.08px] text-white/60">
          {header}
        </div>
      )}
      <div className="overflow-hidden rounded-[18px] bg-white/[0.14]">{children}</div>
    </div>
  );
}

export function ListRow({
  label,
  children,
  last = false,
}: {
  label: string;
  children: ReactNode;
  last?: boolean;
}) {
  return (
    <div>
      <div className="flex min-h-[48px] items-center px-4">
        <span className="flex-1 text-[16px]">{label}</span>
        {children}
      </div>
      {!last && <div className="ml-4 h-px bg-white/[0.15]" />}
    </div>
  );
}

export function InputRow({
  label,
  value,
  onChange,
  placeholder,
  suffix,
  type = "text",
  inputMode,
  last = false,
  width = "55%",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  suffix?: string;
  type?: string;
  inputMode?: "text" | "decimal" | "numeric";
  last?: boolean;
  width?: string;
}) {
  return (
    <ListRow label={label} last={last}>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
        inputMode={inputMode}
        style={{ colorScheme: type === "date" ? "dark" : undefined, width: type === "date" ? undefined : width }}
        className={cn(
          "bg-transparent border-none text-white text-right text-[16px]",
          type === "date" ? "text-[15px]" : "tabular-nums"
        )}
      />
      {suffix && <span className="ml-1 text-[16px] text-white/40">{suffix}</span>}
    </ListRow>
  );
}
