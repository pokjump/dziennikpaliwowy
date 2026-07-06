import { GarageTabIcon, DashboardTabIcon } from "./icons";

export type AppTab = "garage" | "dashboard";

export function TabBar({ tab, onChange }: { tab: AppTab; onChange: (t: AppTab) => void }) {
  const orange = "#FF9F0A";
  const inactive = "#8E8E93";
  return (
    <div
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+18px)] left-1/2 z-20 flex -translate-x-1/2 gap-1 rounded-full border-[0.5px] border-white/[0.12] bg-[rgba(28,28,30,0.72)] p-[5px] shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-2xl backdrop-saturate-[1.8]"
    >
      <div
        onClick={() => onChange("garage")}
        className="flex cursor-pointer flex-col items-center gap-0.5 rounded-full px-6 py-2 transition-transform active:scale-95"
        style={{ background: tab === "garage" ? "rgba(255,159,10,0.16)" : "transparent" }}
      >
        <GarageTabIcon color={tab === "garage" ? orange : inactive} />
        <span className="text-[10px] font-semibold" style={{ color: tab === "garage" ? orange : inactive }}>
          Garaż
        </span>
      </div>
      <div
        onClick={() => onChange("dashboard")}
        className="flex cursor-pointer flex-col items-center gap-0.5 rounded-full px-6 py-2 transition-transform active:scale-95"
        style={{ background: tab === "dashboard" ? "rgba(255,159,10,0.16)" : "transparent" }}
      >
        <DashboardTabIcon color={tab === "dashboard" ? orange : inactive} />
        <span className="text-[10px] font-semibold" style={{ color: tab === "dashboard" ? orange : inactive }}>
          Dashboard
        </span>
      </div>
    </div>
  );
}
