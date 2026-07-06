"use client";

import { GlassCard } from "@/components/ios/GlassCard";
import { CheckIcon, ChevronRightIcon } from "@/components/ios/icons";
import { consumptionColors, FUEL_BG, FUEL_FG, FUEL_LABEL } from "@/lib/fuel-colors";
import { fmtDate, fmtDecimal, fmtN, fmtPln } from "@/lib/format";
import type { FuelEntry } from "@/lib/types";

export function FuelTab({
  entries,
  isDual,
  onEditEntry,
}: {
  entries: FuelEntry[];
  isDual: boolean;
  onEditEntry: (entry: FuelEntry) => void;
}) {
  if (entries.length === 0) {
    return (
      <div className="mx-4 mt-2 rounded-[22px] border border-dashed border-white/[0.16] px-6 py-10 text-center">
        <div className="text-[17px] font-semibold">Brak wpisów</div>
        <div className="mt-1 text-[14px] text-white/60">Dodaj pierwsze tankowanie przyciskiem +.</div>
      </div>
    );
  }

  return (
    <div>
      <div className="px-9 pb-1.5 text-[13px] uppercase tracking-[0.3px] text-white/60">Historia tankowań</div>
      <GlassCard className="mx-4">
        {entries.map((e, i) => {
          const cons = consumptionColors(e.consumption);
          return (
            <div
              key={e.id}
              onClick={() => onEditEntry(e)}
              className="flex cursor-pointer items-center gap-3 px-4 py-3 active:bg-white/[0.04]"
              style={{ borderTop: i === 0 ? "none" : "0.5px solid rgba(84,84,88,0.5)" }}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[15px] font-semibold">{fmtDate(e.date)}</span>
                  {isDual && (
                    <span
                      className="rounded-full px-[7px] py-0.5 text-[10px] font-semibold"
                      style={{ background: FUEL_BG[e.fuelType], color: FUEL_FG[e.fuelType] }}
                    >
                      {FUEL_LABEL[e.fuelType]}
                    </span>
                  )}
                  {e.fullTank && <CheckIcon />}
                </div>
                <div className="mt-[3px] text-[13px] tabular-nums text-white/55">
                  {fmtN(e.odometer)} km · {fmtDecimal(e.liters)} l · {fmtDecimal(e.pricePerLiter)} zł/l
                </div>
              </div>
              {e.consumption != null && (
                <span
                  className="rounded-full px-[9px] py-[3px] text-[12px] font-bold tabular-nums"
                  style={{ background: cons.bg, color: cons.fg }}
                >
                  {fmtDecimal(e.consumption, 1)}
                </span>
              )}
              <div className="min-w-[72px] text-right text-[15px] font-bold tabular-nums">{fmtPln(e.totalCost)}</div>
              <ChevronRightIcon />
            </div>
          );
        })}
      </GlassCard>
      <div className="px-9 pt-2.5 text-[12px] text-white/40">Stuknij wpis, aby edytować lub usunąć.</div>
    </div>
  );
}
