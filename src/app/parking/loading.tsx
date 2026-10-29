import { GlassCard } from "@/components/ios/GlassCard";
import { SpinnerIcon } from "@/components/ios/icons";

export default function ParkingLoading() {
  return (
    <GlassCard className="px-4 py-3.5">
      <div className="flex items-center gap-3 text-[15px] text-white/70">
        <SpinnerIcon size={16} />
        Wczytuję pojazdy…
      </div>
    </GlassCard>
  );
}
