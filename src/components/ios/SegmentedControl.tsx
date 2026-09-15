interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-0.5 rounded-[10px] bg-white/[0.14] p-0.5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <div
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className="flex-1 cursor-pointer rounded-[8px] py-[7px] text-center text-[13px] font-semibold transition-colors"
            style={{
              color: active ? "#FFFFFF" : "rgba(235,235,245,0.6)",
              background: active ? "#636366" : "transparent",
            }}
          >
            {opt.label}
          </div>
        );
      })}
    </div>
  );
}

const CHIP_ACCENT = "#FF9F0A";

export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <div
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className="cursor-pointer rounded-full px-3.5 py-[7px] text-[13px] font-semibold"
            style={{
              color: active ? "#000" : "rgba(235,235,245,0.75)",
              background: active ? CHIP_ACCENT : "rgba(118,118,128,0.16)",
              border: `0.5px solid ${active ? CHIP_ACCENT : "rgba(255,255,255,0.08)"}`,
            }}
          >
            {opt.label}
          </div>
        );
      })}
    </div>
  );
}
