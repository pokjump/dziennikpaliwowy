import { GarageTabIcon, DashboardTabIcon, StationsTabIcon } from "./icons";

export type AppTab = "garage" | "dashboard" | "stations";

const TABS: { value: AppTab; label: string; Icon: (props: { color: string }) => React.JSX.Element }[] = [
  { value: "garage", label: "Garaż", Icon: GarageTabIcon },
  { value: "dashboard", label: "Dashboard", Icon: DashboardTabIcon },
  { value: "stations", label: "Stacje", Icon: StationsTabIcon },
];

export function TabBar({ tab, onChange }: { tab: AppTab; onChange: (t: AppTab) => void }) {
  const orange = "#FF9F0A";
  const inactive = "#8E8E93";
  return (
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+18px)] left-1/2 z-20 flex -translate-x-1/2 gap-1 rounded-full border-[0.5px] border-white/[0.12] bg-[rgba(28,28,30,0.72)] p-[5px] shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-2xl backdrop-saturate-[1.8]">
      {TABS.map(({ value, label, Icon }) => {
        const active = tab === value;
        return (
          <div
            key={value}
            onClick={() => onChange(value)}
            className="flex cursor-pointer flex-col items-center gap-0.5 rounded-full px-6 py-2 transition-transform active:scale-95"
            style={{ background: active ? "rgba(255,159,10,0.16)" : "transparent" }}
          >
            <Icon color={active ? orange : inactive} />
            <span className="text-[10px] font-semibold" style={{ color: active ? orange : inactive }}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
