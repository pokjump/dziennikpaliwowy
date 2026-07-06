export function ToggleSwitch({
  checked,
  onChange,
  onColor = "#30D158",
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  onColor?: string;
}) {
  return (
    <div
      onClick={() => onChange(!checked)}
      className="relative h-[31px] w-[51px] flex-shrink-0 cursor-pointer rounded-full transition-colors duration-200"
      style={{ background: checked ? onColor : "rgba(118,118,128,0.32)" }}
    >
      <div
        className="absolute top-0.5 h-[27px] w-[27px] rounded-full bg-white shadow-md transition-[left] duration-200"
        style={{ left: checked ? "22px" : "2px", transitionTimingFunction: "cubic-bezier(0.34,1.4,0.6,1)" }}
      />
    </div>
  );
}
