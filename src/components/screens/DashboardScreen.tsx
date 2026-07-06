"use client";

import { GlassCard } from "@/components/ios/GlassCard";
import { LargeTitleHeader } from "@/components/ios/NavHeader";
import { SegmentedControl } from "@/components/ios/SegmentedControl";
import { fmtDecimal, fmtN } from "@/lib/format";
import type { FuelPrices, Vehicle } from "@/lib/types";

interface MonthStat {
  month: string;
  cost: number;
  liters: number;
  consumption: number | null;
  entries: number;
  distance: number;
}

interface VehicleStat {
  id: string;
  name: string;
  totalCost: number;
  totalLiters: number;
  totalDistance: number;
  avgConsumption: number | null;
  entryCount: number;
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
  totalTrips: number;
  months: MonthStat[];
  vehicleStats: VehicleStat[];
}

function BarChart({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(...values, 1);
  return (
    <div className="mt-3.5 flex h-24 items-end gap-[5px]">
      {values.map((v, i) => {
        const h = Math.max((v / max) * 80, v > 0 ? 4 : 2);
        return (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-[5px]">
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

  return (
    <div
      className="absolute inset-0 overflow-y-auto pb-36"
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
        <div className="mx-4 mb-3.5">
          <SegmentedControl
            options={[{ value: "all", label: "Wszystkie" }, ...vehicles.map((v) => ({ value: v.id, label: v.model }))]}
            value={selectedVehicle}
            onChange={onChangeVehicle}
          />
        </div>
      )}

      {fuelPrices && (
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

      {stats && (
        <>
          <div className="mx-4 mb-3 grid grid-cols-2 gap-3">
            <GlassCard className="p-4">
              <div className="text-[13px] text-white/60">Łączny koszt</div>
              <div className="mt-1 text-[26px] font-bold tabular-nums text-[#FF9F0A]">
                {stats.totalCost.toFixed(0)}
                <span className="text-[15px] font-medium text-white/50"> zł</span>
              </div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-[13px] text-white/60">Łącznie litrów</div>
              <div className="mt-1 text-[26px] font-bold tabular-nums">
                {stats.totalLiters.toFixed(0)}
                <span className="text-[15px] font-medium text-white/50"> l</span>
              </div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-[13px] text-white/60">Śr. spalanie</div>
              <div className="mt-1 text-[26px] font-bold tabular-nums">
                {stats.avgConsumption != null ? fmtDecimal(stats.avgConsumption, 1) : "—"}
                <span className="text-[15px] font-medium text-white/50"> l/100</span>
              </div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-[13px] text-white/60">Dystans</div>
              <div className="mt-1 text-[26px] font-bold tabular-nums">
                {fmtN(stats.totalDistance)}
                <span className="text-[15px] font-medium text-white/50"> km</span>
              </div>
            </GlassCard>
          </div>

          <div className="mx-4 mb-3">
            <GlassCard className="p-4">
              <div className="text-[15px] font-semibold">Koszty miesięczne</div>
              <BarChart values={stats.months.map((m) => m.cost)} color="#FF9F0A" />
              <MonthLabels labels={stats.months.map((m) => m.month)} />
            </GlassCard>
          </div>

          <div className="mx-4 mb-3">
            <GlassCard className="p-4">
              <div className="text-[15px] font-semibold">Dystans miesięczny</div>
              <BarChart values={stats.months.map((m) => m.distance)} color="#0A84FF" />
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

          {selectedVehicle === "all" && stats.vehicleStats.length > 1 && (
            <div className="mx-4 mb-3">
              <GlassCard>
                <div className="px-4 pb-2.5 pt-3.5 text-[15px] font-semibold">Porównanie pojazdów</div>
                {stats.vehicleStats.map((v, i) => (
                  <div
                    key={v.id}
                    className="flex items-center px-4 py-[11px]"
                    style={{ borderTop: i === 0 ? "none" : "0.5px solid rgba(84,84,88,0.5)" }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-semibold">{v.name}</div>
                      <div className="mt-0.5 text-[12px] text-white/55">
                        {v.entryCount} tankowań · {fmtN(v.totalDistance)} km
                      </div>
                    </div>
                    <div className="mr-[18px] text-right">
                      <div className="text-[15px] font-bold tabular-nums text-[#FF9F0A]">{v.totalCost.toFixed(0)} zł</div>
                      <div className="text-[10px] text-white/45">koszt</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[15px] font-bold tabular-nums">
                        {v.avgConsumption != null ? `${fmtDecimal(v.avgConsumption, 1)} l/100` : "—"}
                      </div>
                      <div className="text-[10px] text-white/45">spalanie</div>
                    </div>
                  </div>
                ))}
              </GlassCard>
            </div>
          )}

          <div className="mx-4 grid grid-cols-3 gap-3">
            <GlassCard className="rounded-[18px] p-3 text-center">
              <div className="text-[19px] font-bold tabular-nums">{stats.totalEntries}</div>
              <div className="mt-0.5 text-[11px] text-white/50">Tankowań</div>
            </GlassCard>
            <GlassCard className="rounded-[18px] p-3 text-center">
              <div className="text-[19px] font-bold tabular-nums">{stats.totalTrips}</div>
              <div className="mt-0.5 text-[11px] text-white/50">Podróży</div>
            </GlassCard>
            <GlassCard className="rounded-[18px] p-3 text-center">
              <div className="text-[19px] font-bold tabular-nums">
                {stats.avgPricePerLiter != null ? `${fmtDecimal(stats.avgPricePerLiter)} zł` : "—"}
              </div>
              <div className="mt-0.5 text-[11px] text-white/50">Śr. cena/l</div>
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
}
