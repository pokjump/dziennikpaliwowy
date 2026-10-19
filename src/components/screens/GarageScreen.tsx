"use client";

import { GlassCard } from "@/components/ios/GlassCard";
import { LargeTitleHeader, GlassIconButton } from "@/components/ios/NavHeader";
import { CarIcon, PlusIcon, EllipsisIcon, ChevronRightIcon, ParkingIcon } from "@/components/ios/icons";
import { VehicleLogo } from "@/components/VehicleLogo";
import { FUEL_BG, FUEL_FG, FUEL_LABEL } from "@/lib/fuel-colors";
import type { FuelEntry, Vehicle } from "@/lib/types";

export function GarageScreen({
  vehicles,
  loading,
  inactiveVehicleIds,
  entriesByVehicle,
  onOpenVehicle,
  onAddVehicle,
  onOpenActions,
  onOpenParking,
}: {
  vehicles: Vehicle[];
  loading: boolean;
  inactiveVehicleIds: Set<string>;
  entriesByVehicle: Record<string, FuelEntry[]>;
  onOpenVehicle: (vehicle: Vehicle) => void;
  onAddVehicle: () => void;
  onOpenActions: (vehicle: Vehicle) => void;
  onOpenParking: () => void;
}) {
  return (
    <div
      className="absolute inset-0 overflow-y-auto pb-36"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)", animation: "screenin 0.35s cubic-bezier(0.32,0.72,0,1)" }}
    >
      <LargeTitleHeader
        title="Garaż"
        action={
          <div className="flex gap-2.5">
            <GlassIconButton onClick={onOpenParking}>
              <ParkingIcon />
            </GlassIconButton>
            <GlassIconButton onClick={onAddVehicle}>
              <PlusIcon />
            </GlassIconButton>
          </div>
        }
      />

      {loading ? (
        <div className="flex flex-col gap-3 px-4 pt-1">
          {[0, 1].map((i) => (
            <div key={i} className="h-[115px] animate-pulse rounded-[22px] bg-white/[0.06]" />
          ))}
        </div>
      ) : vehicles.length > 0 ? (
        <div className="flex flex-col gap-3 px-4 pt-1">
          {vehicles.map((v) => {
            const tankLabel =
              v.fuelType === "lpg"
                ? `${v.tankCapacity} l LPG · ${v.secondaryTankCapacity} l Pb`
                : `${v.tankCapacity} l`;
            const count = entriesByVehicle[v.id]?.length ?? 0;
            return (
              <GlassCard
                key={v.id}
                className={inactiveVehicleIds.has(v.id) ? "opacity-45 grayscale transition-opacity" : "transition-opacity"}
              >
                <div
                  onClick={() => onOpenVehicle(v)}
                  className="flex cursor-pointer items-center gap-3.5 px-4 py-3.5 active:bg-white/[0.04]"
                >
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-[rgba(255,159,10,0.16)]">
                    <VehicleLogo brand={v.brand} size={24} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[17px] font-semibold tracking-[-0.43px]">
                      {v.brand} {v.model}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        className="rounded-full px-2 py-[2.5px] text-[11px] font-semibold"
                        style={{ background: FUEL_BG[v.fuelType], color: FUEL_FG[v.fuelType] }}
                      >
                        {FUEL_LABEL[v.fuelType]}
                      </span>
                      {v.fuelType === "lpg" && (
                        <span className="rounded-full bg-[rgba(255,214,10,0.14)] px-2 py-[2.5px] text-[11px] font-semibold text-[#FFD60A]">
                          + Benzyna
                        </span>
                      )}
                      <span className="text-[13px] text-white/60">{tankLabel}</span>
                    </div>
                  </div>
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenActions(v);
                    }}
                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full active:bg-white/[0.08]"
                  >
                    <EllipsisIcon />
                  </div>
                </div>
                <div className="ml-[74px] h-px bg-white/[0.15]" />
                <div
                  onClick={() => onOpenVehicle(v)}
                  className="flex cursor-pointer items-center justify-between py-[11px] pl-[74px] pr-4 active:bg-white/[0.04]"
                >
                  <span className="text-[15px] font-medium text-[#FF9F0A]">Historia tankowań</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] text-white/60">{count} wpisów</span>
                    <ChevronRightIcon />
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <div className="mx-4 mt-10 rounded-[22px] border border-dashed border-white/[0.16] px-6 py-11 text-center">
          <div className="flex justify-center opacity-50">
            <CarIcon color="#8E8E93" size={40} />
          </div>
          <div className="mt-3 text-[17px] font-semibold">Brak pojazdów</div>
          <div className="mt-1 text-[14px] leading-[19px] text-white/60">
            Dodaj swój pierwszy pojazd,
            <br />
            aby zacząć śledzić tankowania.
          </div>
          <div
            onClick={onAddVehicle}
            className="mt-[18px] inline-flex cursor-pointer rounded-full bg-[#FF9F0A] px-[22px] py-2.5 text-[15px] font-semibold text-black active:opacity-75"
          >
            Dodaj pojazd
          </div>
        </div>
      )}
    </div>
  );
}
