"use client";

import { useState } from "react";
import { GlassCard } from "@/components/ios/GlassCard";
import { LargeTitleHeader } from "@/components/ios/NavHeader";
import { SegmentedControl } from "@/components/ios/SegmentedControl";
import { MonthOverview, defaultMonth } from "@/components/dashboard/MonthOverview";
import { VehicleChips } from "@/components/dashboard/VehicleChips";
import { fmtDecimal, fmtN } from "@/lib/format";
import type { FuelPrices, Vehicle } from "@/lib/types";

export interface MonthStat {
  month: string;
  cost: number;
  liters: number;
  entries: number;
  consumption: number | null;
  avgPricePerLiter: number | null;
  distance: number;
}

interface VehicleStat {
  id: string;
  name: string;
  totalCost: number;
  totalDistance: number;
  avgConsumption: number | null;
  entryCount: number;
  monthly: { cost: number; distance: number; entries: number }[];
}

export interface Stats {
  year: number;
  availableYears: number[];
  totalCost: number;
  totalLiters: number;
  totalDistance: number;
  avgConsumption: number | null;
  avgPricePerLiter: number | null;
  totalEntries: number;
  months: MonthStat[];
  previousDecember: MonthStat;
  vehicleStats: VehicleStat[];
}

type Period = "year" | "month";

const TOP_VEHICLES = 5;

function monthlyAverage(values: number[]): number | null {
  const filled = values.filter((v) => v > 0);
  return filled.length > 0 ? filled.reduce((sum, v) => sum + v, 0) / filled.length : null;
}

function BarChart({ values, color, onSelect }: { values: number[]; color: string; onSelect?: (index: number) => void }) {
  const max = Math.max(...values, 1);
  return (
    <div className="mt-3.5 flex h-24 items-end gap-[5px]">
      {values.map((v, i) => {
        const h = Math.max((v / max) * 80, v > 0 ? 4 : 2);
        return (
          <div
            key={i}
            onClick={onSelect ? () => onSelect(i) : undefined}
            className={`flex h-full flex-1 flex-col items-center justify-end gap-[5px] ${onSelect ? "cursor-pointer active:opacity-60" : ""}`}
          >
            <div
              className="w-full origin-bottom rounded-[4px_4px_2px_2px]"
              style={{
                height: `${h}px`,
                background: v > 0 ? color : "rgba(118,118,128,0.25)",
                animation: "barup 0.6s cubic-bezier(0.34,1.3,0.5,1)",
              }}
            />
          </div>
        );
      })}
    </div>
  );
}

function MonthLabels({ labels }: { labels: string[] }) {
  return (
    <div className="mt-1.5 flex gap-[5px]">
      {labels.map((l, i) => (
        <div key={i} className="flex-1 text-center text-[9px] text-white/45">
          {l}
        </div>
      ))}
    </div>
  );
}

function ConsumptionChart({ months }: { months: MonthStat[] }) {
  const dots = months
    .map((m, i) => ({ ...m, i }))
    .filter((m) => m.consumption != null) as (MonthStat & { i: number })[];

  if (dots.length < 2) {
    return <div className="py-7 text-center text-[14px] text-white/50">Za mało danych</div>;
  }

  const vals = dots.map((d) => d.consumption as number);
  const mx = Math.max(...vals) * 1.08;
  const mn = Math.min(...vals) * 0.92;
  const rg = mx - mn || 1;
  const points = dots.map((d, k) => {
    const x = +(14 + (k / (dots.length - 1)) * 312).toFixed(1);
    const y = +(96 - (((d.consumption as number) - mn) / rg) * 74).toFixed(1);
    return { x, y, label: fmtDecimal(d.consumption as number, 1) };
  });
  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <svg width="100%" height="110" viewBox="0 0 340 110" style={{ marginTop: 10, overflow: "visible" }}>
      <polyline points={polyline} fill="none" stroke="#FF9F0A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="3.5" fill="#FF9F0A" />
          <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="9" fill="rgba(235,235,245,0.6)">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function DashboardScreen({
  stats,
  vehicles,
  selectedVehicle,
  selectedYear,
  fuelPrices,
  onChangeVehicle,
  onChangeYear,
}: {
  stats: Stats | null;
  vehicles: Vehicle[];
  selectedVehicle: string;
  selectedYear: number;
  fuelPrices: FuelPrices | null;
  onChangeVehicle: (id: string) => void;
  onChangeYear: (year: number) => void;
}) {
  const years = stats?.availableYears?.length ? stats.availableYears : [selectedYear];
  const [period, setPeriod] = useState<Period>("year");
  const [pickedMonth, setPickedMonth] = useState<number | null>(null);
  const [showAllVehicles, setShowAllVehicles] = useState(false);

  const openMonth = (month: number) => {
    setPickedMonth(month);
    setPeriod("month");
  };

  const avgMonthlyCost = stats ? monthlyAverage(stats.months.map((m) => m.cost)) : null;
  const avgMonthlyDistance = stats ? monthlyAverage(stats.months.map((m) => m.distance)) : null;
  const vehicleRanking = stats ? [...stats.vehicleStats].sort((a, b) => b.totalCost - a.totalCost) : [];
  const maxVehicleCost = Math.max(...vehicleRanking.map((v) => v.totalCost), 1);
  const visibleVehicles = showAllVehicles ? vehicleRanking : vehicleRanking.slice(0, TOP_VEHICLES);

  return (
    <div
      className="absolute inset-0 overflow-y-auto overflow-x-hidden pb-36"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)", animation: "screenin 0.35s cubic-bezier(0.32,0.72,0,1)" }}
    >
      <LargeTitleHeader
        title="Dashboard"
        action={
          <div className="relative">
            <select
              value={selectedYear}
              onChange={(e) => onChangeYear(parseInt(e.target.value, 10))}
              className="appearance-none rounded-full border-[0.5px] border-white/[0.12] bg-[rgba(120,120,128,0.24)] px-[13px] py-1.5 text-[14px] font-semibold text-[#FF9F0A] backdrop-blur-lg"
            >
              {years.map((y) => (
                <option key={y} value={y} className="bg-[#1c1c1e] text-white">
                  {y}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {vehicles.length > 1 && (
        <div className="mb-3">
          <VehicleChips vehicles={vehicles} value={selectedVehicle} onChange={onChangeVehicle} />
        </div>
      )}

      <div className="mx-4 mb-3.5">
        <SegmentedControl
          options={[
            { value: "year", label: `Rok ${selectedYear}` },
            { value: "month", label: "Miesiąc" },
          ]}
          value={period}
          onChange={setPeriod}
        />
      </div>

      {period === "month" && stats && (
        <div className="mx-4 mb-3">
          <MonthOverview
            stats={stats}
            month={pickedMonth ?? defaultMonth(stats)}
            onChangeMonth={setPickedMonth}
            showVehicles={selectedVehicle === "all" && stats.vehicleStats.length > 1}
          />
        </div>
      )}

      {period === "year" && fuelPrices && (
        <div className="mx-4 mb-3">
          <GlassCard className="px-4 py-3.5">
            <div className="text-[12px] font-semibold uppercase tracking-[0.5px] text-white/60">Średnie ceny paliw</div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <div>
                <div className="text-[13px] text-white/60">Pb95</div>
                <div className="mt-0.5 text-[17px] font-semibold">
                  {fuelPrices.benzyna95 != null ? `${fmtDecimal(fuelPrices.benzyna95)} zł` : "—"}
                </div>
              </div>
              <div>
                <div className="text-[13px] text-white/60">ON</div>
                <div className="mt-0.5 text-[17px] font-semibold">
                  {fuelPrices.diesel != null ? `${fmtDecimal(fuelPrices.diesel)} zł` : "—"}
                </div>
              </div>
              <div>
                <div className="text-[13px] text-white/60">LPG</div>
                <div className="mt-0.5 text-[17px] font-semibold">
                  {fuelPrices.lpg != null ? `${fmtDecimal(fuelPrices.lpg)} zł` : "—"}
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      )}

      {period === "year" && stats && (
        <>
          <div className="mx-4 mb-3 grid grid-cols-2 gap-3">
            <GlassCard className="p-4">
              <div className="text-[13px] text-white/60">Łączny koszt</div>
              <div className="mt-1 truncate text-[24px] font-bold tabular-nums text-[#FF9F0A]">
                {fmtN(Math.round(stats.totalCost))}
                <span className="text-[15px] font-medium text-white/50"> zł</span>
              </div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-[13px] text-white/60">Łącznie litrów</div>
              <div className="mt-1 truncate text-[24px] font-bold tabular-nums">
                {fmtN(Math.round(stats.totalLiters))}
                <span className="text-[15px] font-medium text-white/50"> l</span>
              </div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-[13px] text-white/60">Śr. spalanie</div>
              <div className="mt-1 truncate text-[24px] font-bold tabular-nums">
                {stats.avgConsumption != null ? fmtDecimal(stats.avgConsumption, 1) : "—"}
                <span className="text-[15px] font-medium text-white/50"> l/100</span>
              </div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-[13px] text-white/60">Dystans</div>
              <div className="mt-1 truncate text-[24px] font-bold tabular-nums">
                {fmtN(stats.totalDistance)}
                <span className="text-[15px] font-medium text-white/50"> km</span>
              </div>
            </GlassCard>
          </div>

          <div className="mx-4 mb-3">
            <GlassCard className="p-4">
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-[15px] font-semibold">Koszty miesięczne</div>
                {avgMonthlyCost != null && (
                  <div className="text-[12px] tabular-nums text-white/50">śr. {fmtN(Math.round(avgMonthlyCost))} zł / mies.</div>
                )}
              </div>
              <BarChart values={stats.months.map((m) => m.cost)} color="#FF9F0A" onSelect={openMonth} />
              <MonthLabels labels={stats.months.map((m) => m.month)} />
              <div className="mt-2 text-[11px] text-white/35">Stuknij miesiąc, aby zobaczyć szczegóły.</div>
            </GlassCard>
          </div>

          <div className="mx-4 mb-3">
            <GlassCard className="p-4">
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-[15px] font-semibold">Dystans miesięczny</div>
                {avgMonthlyDistance != null && (
                  <div className="text-[12px] tabular-nums text-white/50">śr. {fmtN(Math.round(avgMonthlyDistance))} km / mies.</div>
                )}
              </div>
              <BarChart values={stats.months.map((m) => m.distance)} color="#0A84FF" onSelect={openMonth} />
              <MonthLabels labels={stats.months.map((m) => m.month)} />
            </GlassCard>
          </div>

          <div className="mx-4 mb-3">
            <GlassCard className="p-4">
              <div className="text-[15px] font-semibold">
                Spalanie w czasie <span className="text-[13px] font-normal text-white/50">l/100 km</span>
              </div>
              <ConsumptionChart months={stats.months} />
            </GlassCard>
          </div>

          {selectedVehicle === "all" && vehicleRanking.length > 1 && (
            <div className="mx-4 mb-3">
              <GlassCard>
                <div className="flex items-baseline justify-between px-4 pb-1 pt-3.5">
                  <div className="text-[15px] font-semibold">Porównanie pojazdów</div>
                  <div className="text-[12px] text-white/50">wg kosztu</div>
                </div>
                {visibleVehicles.map((v) => (
                  <div
                    key={v.id}
                    onClick={() => onChangeVehicle(v.id)}
                    className="cursor-pointer px-4 py-2.5 active:bg-white/[0.04]"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate text-[14px] font-semibold">{v.name}</span>
                      <span className="flex-shrink-0 text-[14px] font-bold tabular-nums text-[#FF9F0A]">
                        {fmtN(Math.round(v.totalCost))} zł
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-[#FF9F0A]"
                        style={{ width: `${Math.max((v.totalCost / maxVehicleCost) * 100, v.totalCost > 0 ? 2 : 0)}%` }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-[11px] tabular-nums text-white/50">
                      <span>
                        {v.entryCount} tankowań · {fmtN(v.totalDistance)} km
                      </span>
                      <span>{v.avgConsumption != null ? `${fmtDecimal(v.avgConsumption, 1)} l/100` : "—"}</span>
                    </div>
                  </div>
                ))}
                {vehicleRanking.length > TOP_VEHICLES && (
                  <button
                    onClick={() => setShowAllVehicles((s) => !s)}
                    className="w-full border-t-[0.5px] border-[rgba(84,84,88,0.5)] py-3 text-center text-[14px] font-medium text-[#FF9F0A] active:opacity-60"
                  >
                    {showAllVehicles ? "Pokaż mniej" : `Pokaż wszystkie (${vehicleRanking.length})`}
                  </button>
                )}
              </GlassCard>
            </div>
          )}

          <div className="mx-4 grid grid-cols-3 gap-3">
            <GlassCard className="rounded-[18px] px-2 py-3 text-center">
              <div className="text-[18px] font-bold tabular-nums">{stats.totalEntries}</div>
              <div className="mt-0.5 text-[11px] text-white/50">Tankowań</div>
            </GlassCard>
            <GlassCard className="rounded-[18px] px-2 py-3 text-center">
              <div className="text-[18px] font-bold tabular-nums">
                {stats.avgPricePerLiter != null ? `${fmtDecimal(stats.avgPricePerLiter)} zł` : "—"}
              </div>
              <div className="mt-0.5 text-[11px] text-white/50">Śr. cena/l</div>
            </GlassCard>
            <GlassCard className="rounded-[18px] px-2 py-3 text-center">
              <div className="text-[18px] font-bold tabular-nums">
                {stats.totalDistance > 0 ? `${fmtDecimal((stats.totalCost / stats.totalDistance) * 100)} zł` : "—"}
              </div>
              <div className="mt-0.5 text-[11px] text-white/50">Na 100 km</div>
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
}
