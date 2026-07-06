"use client";

import { GlassIconButton } from "@/components/ios/NavHeader";
import { SegmentedControl } from "@/components/ios/SegmentedControl";
import { ChevronLeftIcon, EllipsisIcon, PlusIcon } from "@/components/ios/icons";
import { FUEL_BG, FUEL_FG, FUEL_LABEL } from "@/lib/fuel-colors";
import { FuelTab } from "./FuelTab";
import { TripsTab } from "./TripsTab";
import { RemindersTab } from "./RemindersTab";
import type { FuelEntry, Reminder, Trip, Vehicle } from "@/lib/types";

export type VehicleTab = "fuel" | "trips" | "reminders";

export function VehicleScreen({
  vehicle,
  entries,
  trips,
  reminders,
  activeTab,
  isOffline,
  notifPermission,
  onChangeTab,
  onBack,
  onAdd,
  onOpenActions,
  onEditEntry,
  onDeleteTrip,
  onToggleReminder,
  onDeleteReminder,
  onEnableNotifications,
}: {
  vehicle: Vehicle;
  entries: FuelEntry[];
  trips: Trip[];
  reminders: Reminder[];
  activeTab: VehicleTab;
  isOffline: boolean;
  notifPermission: NotificationPermission;
  onChangeTab: (tab: VehicleTab) => void;
  onBack: () => void;
  onAdd: () => void;
  onOpenActions: () => void;
  onEditEntry: (entry: FuelEntry) => void;
  onDeleteTrip: (trip: Trip) => void;
  onToggleReminder: (reminder: Reminder) => void;
  onDeleteReminder: (reminder: Reminder) => void;
  onEnableNotifications: () => void;
}) {
  const isDual = vehicle.fuelType === "lpg";
  const latestOdometer = entries.length > 0 ? Math.max(...entries.map((e) => e.odometer)) : 0;

  return (
    <div
      className="absolute inset-0 overflow-y-auto bg-[#0a0a0c] pb-10"
      style={{ animation: "vslide 0.4s cubic-bezier(0.32,0.72,0,1)" }}
    >
      <div
        className="flex items-center gap-3 px-4 pb-3"
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 10px)" }}
      >
        <GlassIconButton onClick={onBack} size={36}>
          <ChevronLeftIcon />
        </GlassIconButton>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[20px] font-bold tracking-[-0.4px]">
            {vehicle.brand} {vehicle.model}
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            <span
              className="rounded-full px-2 py-[2.5px] text-[11px] font-semibold"
              style={{ background: FUEL_BG[vehicle.fuelType], color: FUEL_FG[vehicle.fuelType] }}
            >
              {FUEL_LABEL[vehicle.fuelType]}
            </span>
            {isDual && (
              <span className="rounded-full bg-[rgba(255,214,10,0.14)] px-2 py-[2.5px] text-[11px] font-semibold text-[#FFD60A]">
                + Benzyna
              </span>
            )}
            {isOffline && (
              <span className="flex items-center gap-1 rounded-full bg-[rgba(255,214,10,0.14)] px-2 py-[2.5px] text-[11px] font-semibold text-[#FFD60A]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFD60A]" />
                Offline
              </span>
            )}
          </div>
        </div>
        <GlassIconButton onClick={onAdd} size={36}>
          <PlusIcon />
        </GlassIconButton>
        <GlassIconButton onClick={onOpenActions} size={36}>
          <EllipsisIcon />
        </GlassIconButton>
      </div>

      <div className="px-4 pb-3">
        <SegmentedControl
          options={[
            { value: "fuel", label: "Tankowania" },
            { value: "trips", label: "Podróże" },
            { value: "reminders", label: "Przypomnienia" },
          ]}
          value={activeTab}
          onChange={onChangeTab}
        />
      </div>

      {activeTab === "fuel" && <FuelTab entries={entries} isDual={isDual} onEditEntry={onEditEntry} />}
      {activeTab === "trips" && <TripsTab trips={trips} onDeleteTrip={onDeleteTrip} />}
      {activeTab === "reminders" && (
        <RemindersTab
          reminders={reminders}
          latestOdometer={latestOdometer}
          notifPermission={notifPermission}
          onEnableNotifications={onEnableNotifications}
          onToggle={onToggleReminder}
          onDelete={onDeleteReminder}
        />
      )}
    </div>
  );
}
