"use client";

import { useMemo, useState } from "react";
import { fmtDate, fmtDecimal } from "@/lib/format";
import { FUEL_LABEL, FUEL_FG } from "@/lib/fuel-colors";
import type { FuelEntry } from "@/lib/types";

type SortKey = "date" | "odometer" | "liters" | "pricePerLiter" | "totalCost" | "consumption";

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "date", label: "Data" },
  { key: "odometer", label: "Przebieg" },
  { key: "liters", label: "Litry" },
  { key: "pricePerLiter", label: "Cena/l" },
  { key: "totalCost", label: "Koszt" },
  { key: "consumption", label: "Spalanie" },
];

export function EntriesTable({
  entries,
  vehicleNameById,
  showVehicleColumn = false,
}: {
  entries: FuelEntry[];
  vehicleNameById?: Record<string, string>;
  showVehicleColumn?: boolean;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const sorted = useMemo(() => {
    const copy = [...entries];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const an = av == null ? -Infinity : av;
      const bn = bv == null ? -Infinity : bv;
      const cmp = an < bn ? -1 : an > bn ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [entries, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-white/10 text-left text-white/50">
            {showVehicleColumn && <th className="px-3 py-2 font-medium">Pojazd</th>}
            {COLUMNS.map((c) => (
              <th
                key={c.key}
                onClick={() => toggleSort(c.key)}
                className="cursor-pointer select-none whitespace-nowrap px-3 py-2 text-right font-medium hover:text-white/80"
              >
                {c.label}
                {sortKey === c.key && <span className="ml-1 text-white/40">{sortDir === "asc" ? "↑" : "↓"}</span>}
              </th>
            ))}
            <th className="px-3 py-2 font-medium">Paliwo</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((e) => (
            <tr key={e.id} className="border-b border-white/[0.06] hover:bg-white/[0.03]">
              {showVehicleColumn && <td className="px-3 py-2 text-white/70">{vehicleNameById?.[e.vehicleId] ?? "—"}</td>}
              <td className="px-3 py-2 text-right tabular-nums">{fmtDate(e.date)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{e.odometer.toLocaleString("pl-PL")} km</td>
              <td className="px-3 py-2 text-right tabular-nums">{fmtDecimal(e.liters)} l</td>
              <td className="px-3 py-2 text-right tabular-nums">{fmtDecimal(e.pricePerLiter)} zł</td>
              <td className="px-3 py-2 text-right tabular-nums font-semibold text-[#FF9F0A]">{fmtDecimal(e.totalCost)} zł</td>
              <td className="px-3 py-2 text-right tabular-nums">
                {e.consumption != null ? `${fmtDecimal(e.consumption, 1)} l/100` : "—"}
              </td>
              <td className="px-3 py-2">
                <span className="text-[12px] font-semibold" style={{ color: FUEL_FG[e.fuelType] }}>
                  {FUEL_LABEL[e.fuelType]}
                </span>
              </td>
            </tr>
          ))}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={showVehicleColumn ? 8 : 7} className="px-3 py-8 text-center text-white/40">
                Brak wpisów.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
