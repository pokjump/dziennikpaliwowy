"use client";

import { useEffect, useRef, useState } from "react";
import { GlassCard } from "@/components/ios/GlassCard";
import { fmtDecimal, fmtN } from "@/lib/format";
import type { MonthStat, Stats } from "@/components/screens/DashboardScreen";

const ACCENT = "#FF9F0A";
const WORSE = "#FF453A";
const BETTER = "#30D158";
const TOP_VEHICLES = 5;

export function defaultMonth(stats: Stats): number {
  const now = new Date();
  if (stats.year === now.getFullYear()) return now.getMonth();
  const last = stats.months.map((m) => m.entries > 0).lastIndexOf(true);
  return last >= 0 ? last : 11;
}

const monthName = (year: number, month: number) => {
  const name = new Date(year, month, 1).toLocaleDateString("pl-PL", { month: "long" });
  return name.charAt(0).toUpperCase() + name.slice(1);
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(".", "");

function Delta({ current, previous, higherIsWorse = true }: { current: number | null; previous: number | null; higherIsWorse?: boolean }) {
  if (current == null || previous == null || previous === 0) {
    return <span className="text-[11px] text-white/35">brak porównania</span>;
  }
  const pct = ((current - previous) / previous) * 100;
  if (Math.abs(pct) < 0.5) return <span className="text-[11px] text-white/45">bez zmian</span>;
  const up = pct > 0;
  const color = higherIsWorse ? (up ? WORSE : BETTER) : "rgba(235,235,245,0.6)";
  return (
    <span className="text-[11px] font-semibold tabular-nums" style={{ color }}>
      {up ? "▲" : "▼"} {fmtDecimal(Math.abs(pct), 0)}%
    </span>
  );
}

function Kpi({
  label,
  value,
  unit,
  current,
  previous,
  higherIsWorse,
}: {
  label: string;
  value: string;
  unit: string;
  current: number | null;
  previous: number | null;
  higherIsWorse?: boolean;
}) {
  return (
    <GlassCard className="p-3.5">
      <div className="text-[12px] text-white/60">{label}</div>
      <div className="mt-0.5 truncate text-[21px] font-bold tabular-nums">
        {value}
        <span className="text-[13px] font-medium text-white/50"> {unit}</span>
      </div>
      <div className="mt-0.5">
        <Delta current={current} previous={previous} higherIsWorse={higherIsWorse} />
      </div>
    </GlassCard>
  );
}

export function MonthOverview({
  stats,
  month,
  onChangeMonth,
  showVehicles,
  wide = false,
}: {
  stats: Stats;
  month: number;
  onChangeMonth: (month: number) => void;
  showVehicles: boolean;
  wide?: boolean;
}) {
  const [showAllVehicles, setShowAllVehicles] = useState(false);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    chipRefs.current[month]?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [month]);

  const current: MonthStat = stats.months[month];
  const previous: MonthStat = month > 0 ? stats.months[month - 1] : stats.previousDecember;
  const previousLabel = month > 0 ? capitalize(stats.months[month - 1].month) : `Gru ${stats.year - 1}`;
  const costPer100 = (m: MonthStat) => (m.distance > 0 ? (m.cost / m.distance) * 100 : null);
  const now = new Date();
  const inProgress = stats.year === now.getFullYear() && month === now.getMonth();
  const days = inProgress ? now.getDate() : new Date(stats.year, month + 1, 0).getDate();
  const yearShare = stats.totalCost > 0 ? (current.cost / stats.totalCost) * 100 : 0;

  const vehicles = stats.vehicleStats
    .map((v) => ({ ...v, month: v.monthly[month] }))
    .filter((v) => v.month.entries > 0 || v.month.distance > 0)
    .sort((a, b) => b.month.cost - a.month.cost);
  const maxVehicleCost = Math.max(...vehicles.map((v) => v.month.cost), 1);
  const visibleVehicles = showAllVehicles ? vehicles : vehicles.slice(0, TOP_VEHICLES);

  return (
    <div className="flex flex-col gap-3">
      <div className={`flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${wide ? "" : "-mx-4 px-4"}`}>
        {stats.months.map((m, i) => {
          const active = i === month;
          return (
            <button
              key={i}
              ref={(el) => {
                chipRefs.current[i] = el;
              }}
              onClick={() => onChangeMonth(i)}
              className="min-w-[46px] flex-shrink-0 rounded-[12px] px-2 py-1.5 text-center transition-colors active:opacity-70"
              style={{
                background: active ? ACCENT : "rgba(118,118,128,0.2)",
                color: active ? "#000" : m.entries > 0 ? "#fff" : "rgba(235,235,245,0.35)",
              }}
            >
              <div className="text-[13px] font-semibold">{capitalize(m.month)}</div>
              <div className="text-[10px] tabular-nums" style={{ opacity: active ? 0.7 : 0.55 }}>
                {m.cost > 0 ? `${fmtN(Math.round(m.cost))}` : "—"}
              </div>
            </button>
          );
        })}
      </div>

      <GlassCard className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[13px] text-white/60">
              {monthName(stats.year, month)} {stats.year}
              {inProgress && <span className="ml-1.5 rounded-full bg-white/[0.1] px-1.5 py-px text-[10px] font-semibold text-white/60">w toku</span>}
            </div>
            <div className="mt-0.5 text-[30px] font-bold tabular-nums" style={{ color: ACCENT }}>
              {fmtN(Math.round(current.cost))}
              <span className="text-[16px] font-medium text-white/50"> zł</span>
            </div>
          </div>
          <div className="flex-shrink-0 text-right">
            <Delta current={current.cost} previous={previous.cost} />
            <div className="mt-0.5 text-[11px] text-white/45">
              vs {previousLabel}
              {inProgress && " (cały)"}
            </div>
          </div>
        </div>
        {current.entries === 0 ? (
          <div className="mt-2 text-[13px] text-white/50">Brak tankowań w tym miesiącu.</div>
        ) : (
          <>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
              <div className="h-full rounded-full" style={{ width: `${Math.min(yearShare, 100)}%`, background: ACCENT }} />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-white/50">
              <span>{fmtDecimal(yearShare, 0)}% kosztów roku</span>
              <span className="tabular-nums">{fmtDecimal(current.cost / days, 0)} zł / dzień</span>
            </div>
          </>
        )}
      </GlassCard>

      <div className={`grid gap-3 ${wide ? "grid-cols-4" : "grid-cols-2"}`}>
        <Kpi label="Paliwo" value={fmtN(Math.round(current.liters))} unit="l" current={current.liters} previous={previous.liters} />
        <Kpi
          label="Dystans"
          value={fmtN(current.distance)}
          unit="km"
          current={current.distance}
          previous={previous.distance}
          higherIsWorse={false}
        />
        <Kpi
          label="Śr. spalanie"
          value={current.consumption != null ? fmtDecimal(current.consumption, 1) : "—"}
          unit="l/100"
          current={current.consumption}
          previous={previous.consumption}
        />
        <Kpi
          label="Śr. cena"
          value={current.avgPricePerLiter != null ? fmtDecimal(current.avgPricePerLiter) : "—"}
          unit="zł/l"
          current={current.avgPricePerLiter}
          previous={previous.avgPricePerLiter}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <GlassCard className="rounded-[18px] p-3 text-center">
          <div className="text-[19px] font-bold tabular-nums">{current.entries}</div>
          <div className="mt-0.5 text-[11px] text-white/50">Tankowań</div>
        </GlassCard>
        <GlassCard className="rounded-[18px] p-3 text-center">
          <div className="text-[19px] font-bold tabular-nums">
            {costPer100(current) != null ? `${fmtDecimal(costPer100(current)!)} zł` : "—"}
          </div>
          <div className="mt-0.5 text-[11px] text-white/50">Koszt na 100 km</div>
        </GlassCard>
      </div>

      {showVehicles && vehicles.length > 0 && (
        <GlassCard>
          <div className="flex items-baseline justify-between px-4 pb-1 pt-3.5">
            <div className="text-[15px] font-semibold">Pojazdy w tym miesiącu</div>
            <div className="text-[12px] text-white/50">{vehicles.length}</div>
          </div>
          {visibleVehicles.map((v) => (
            <div key={v.id} className="px-4 py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-[14px] font-medium">{v.name}</span>
                <span className="flex-shrink-0 text-[14px] font-bold tabular-nums" style={{ color: ACCENT }}>
                  {fmtN(Math.round(v.month.cost))} zł
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max((v.month.cost / maxVehicleCost) * 100, v.month.cost > 0 ? 2 : 0)}%`, background: ACCENT }}
                />
              </div>
              <div className="mt-1 text-[11px] text-white/50">
                {v.month.entries} tankowań · {fmtN(v.month.distance)} km
              </div>
            </div>
          ))}
          {vehicles.length > TOP_VEHICLES && (
            <button
              onClick={() => setShowAllVehicles((s) => !s)}
              className="w-full border-t-[0.5px] border-[rgba(84,84,88,0.5)] py-3 text-center text-[14px] font-medium active:opacity-60"
              style={{ color: ACCENT }}
            >
              {showAllVehicles ? "Pokaż mniej" : `Pokaż wszystkie (${vehicles.length})`}
            </button>
          )}
        </GlassCard>
      )}
    </div>
  );
}
