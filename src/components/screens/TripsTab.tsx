"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { GlassCard } from "@/components/ios/GlassCard";
import { TrashIcon } from "@/components/ios/icons";
import { fmtDate, fmtDur, fmtPln } from "@/lib/format";
import type { Trip } from "@/lib/types";

const TripMap = dynamic(() => import("@/components/trip-map"), { ssr: false });

function shortAddress(address: string) {
  return address.split(",").slice(0, 2).join(",");
}

export function TripsTab({ trips, onDeleteTrip }: { trips: Trip[]; onDeleteTrip: (trip: Trip) => void }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (trips.length === 0) {
    return (
      <div className="mx-4 mt-2 rounded-[22px] border border-dashed border-white/[0.16] px-6 py-10 text-center">
        <div className="text-[17px] font-semibold">Brak podróży</div>
        <div className="mt-1 text-[14px] text-white/60">Dodaj pierwszą podróż przyciskiem +.</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 px-4 pt-1">
      {trips.map((trip) => (
        <GlassCard key={trip.id} className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-[12px] text-white/50">{fmtDate(trip.date)}</div>
              <div className="mt-1.5 flex flex-col gap-1">
                <div className="flex items-center gap-2 text-[14px]">
                  <span className="h-2 w-2 flex-shrink-0 rounded-full bg-[#30D158]" />
                  <span className="truncate">{shortAddress(trip.startAddress)}</span>
                </div>
                {trip.waypoints?.map((wp, i) => (
                  <div key={i} className="flex items-center gap-2 text-[13px] text-white/55">
                    <span className="h-2 w-2 flex-shrink-0 rounded-full bg-[#0A84FF]" />
                    <span className="truncate">{shortAddress(wp.address)}</span>
                  </div>
                ))}
                <div className="flex items-center gap-2 text-[14px]">
                  <span className="h-2 w-2 flex-shrink-0 rounded-full bg-[#FF453A]" />
                  <span className="truncate">{shortAddress(trip.endAddress)}</span>
                </div>
              </div>
            </div>
            <div
              onClick={() => onDeleteTrip(trip)}
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full active:bg-white/[0.08]"
            >
              <TrashIcon />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-[12px] bg-white/[0.06] py-2 text-center">
              <div className="text-[10px] text-white/50">Dystans</div>
              <div className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#0A84FF]">{trip.distanceKm} km</div>
            </div>
            <div className="rounded-[12px] bg-white/[0.06] py-2 text-center">
              <div className="text-[10px] text-white/50">Czas</div>
              <div className="mt-0.5 text-[14px] font-semibold tabular-nums">{fmtDur(trip.durationMin)}</div>
            </div>
            <div className="rounded-[12px] bg-white/[0.06] py-2 text-center">
              <div className="text-[10px] text-white/50">Koszt paliwa</div>
              <div className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#30D158]">
                {trip.estimatedFuelCost != null ? fmtPln(trip.estimatedFuelCost) : "—"}
              </div>
            </div>
          </div>

          <div
            onClick={() => setExpanded(expanded === trip.id ? null : trip.id)}
            className="mt-2.5 cursor-pointer py-1 text-center text-[12px] text-white/50 active:opacity-70"
          >
            {expanded === trip.id ? "Ukryj mapę" : "Pokaż mapę"}
          </div>

          {expanded === trip.id && (
            <div className="mt-1 overflow-hidden rounded-[14px]">
              <TripMap
                startCoords={trip.startCoords}
                endCoords={trip.endCoords}
                waypoints={trip.waypoints?.map((wp) => wp.coords)}
                routeGeometry={trip.routeGeometry}
                height="180px"
              />
            </div>
          )}
        </GlassCard>
      ))}
    </div>
  );
}
