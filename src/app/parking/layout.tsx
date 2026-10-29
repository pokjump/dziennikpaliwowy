import type { ReactNode } from "react";
import { GlassIconButton, LargeTitleHeader } from "@/components/ios/NavHeader";
import { ChevronLeftIcon } from "@/components/ios/icons";

export default function ParkingLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className="absolute inset-0 overflow-y-auto pb-16"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)", animation: "pushin var(--spring-smooth-ms) var(--spring-smooth)" }}
    >
      <div className="px-4">
        <GlassIconButton href="/" size={36}>
          <ChevronLeftIcon />
        </GlassIconButton>
      </div>
      <LargeTitleHeader title="Parking UBB" />

      <div className="flex flex-col gap-3 px-4 pt-1">{children}</div>
    </div>
  );
}
