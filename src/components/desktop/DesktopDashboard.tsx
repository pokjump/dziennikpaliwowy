"use client";

import { useMemo, useState } from "react";
import { GlassCard } from "@/components/ios/GlassCard";
import { VehicleLogo } from "@/components/VehicleLogo";
import { InteractiveChart, type ChartPoint } from "@/components/desktop/charts/InteractiveChart";
import { DonutChart } from "@/components/desktop/charts/DonutChart";
import { EntriesTable } from "@/components/desktop/EntriesTable";
import { MonthOverview, defaultMonth } from "@/components/dashboard/MonthOverview";
import { FUEL_FG, FUEL_LABEL } from "@/lib/fuel-colors";
import { fmtDecimal, fmtN } from "@/lib/format";
import type { FuelEntry, FuelPrices, FuelType, Vehicle } from "@/lib/types";
import type { Stats } from "@/components/screens/DashboardScreen";

export function DesktopDashboard({
  vehicles,
  entriesByVehicle,
  stats,
  fuelPrices,
  selectedVehicle,
  selectedYear,
  onChangeVehicle,
  onChangeYear,
}: {
  vehicles: Vehicle[];
  entriesByVehicle: Record<string, FuelEntry[]>;
  stats: Stats | null;
  fuelPrices: FuelPrices | null;
  selectedVehicle: string;
  selectedYear: number;
  onChangeVehicle: (id: string) => void;
  onChangeYear: (year: number) => void;
}) {
  const years = stats?.availableYears?.length ? stats.availableYears : [selectedYear];
  const [pickedMonth, setPickedMonth] = useState<number | null>(null);

  const scopedEntries = useMemo(() => {
    const ids = selectedVehicle === "all" ? vehicles.map((v) => v.id) : [selectedVehicle];
    return ids
      .flatMap((id) => entriesByVehicle[id] || [])
      .filter((e) => new Date(e.date).getFullYear() === selectedYear)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [vehicles, entriesByVehicle, selectedVehicle, selectedYear]);

  const donutSegments = useMemo(() => {
    const byFuel: Record<FuelType, number> = { benzyna: 0, diesel: 0, lpg: 0 };
    scopedEntries.forEach((e) => {
      byFuel[e.fuelType] += e.totalCost;
    });
    return (Object.keys(byFuel) as FuelType[]).map((ft) => ({
      label: FUEL_LABEL[ft],
      value: Math.round(byFuel[ft] * 100) / 100,
      color: FUEL_FG[ft],
    }));
  }, [scopedEntries]);

  const priceLabel = (e: FuelEntry) => new Date(e.date + "T12:00").toLocaleDateString("pl-PL", { day: "numeric", month: "short" });

  const pricePoints: ChartPoint[] = useMemo(
    () => scopedEntries.map((e) => ({ label: priceLabel(e), value: e.pricePerLiter })),
    [scopedEntries]
  );

  const hasLpgVehicle = useMemo(() => {
    const scopedVehicles = selectedVehicle === "all" ? vehicles : vehicles.filter((v) => v.id === selectedVehicle);
    return scopedVehicles.some((v) => v.fuelType === "lpg");
  }, [vehicles, selectedVehicle]);

  const lpgPricePoints: ChartPoint[] = useMemo(
    () => scopedEntries.filter((e) => e.fuelType === "lpg").map((e) => ({ label: priceLabel(e), value: e.pricePerLiter })),
    [scopedEntries]
  );
  const benzynaPricePoints: ChartPoint[] = useMemo(
    () => scopedEntries.filter((e) => e.fuelType === "benzyna").map((e) => ({ label: priceLabel(e), value: e.pricePerLiter })),
    [scopedEntries]
  );

  const vehicleNameById = useMemo(() => Object.fromEntries(vehicles.map((v) => [v.id, `${v.brand} ${v.model}`])), [vehicles]);

  const maxVehicleCost = stats ? Math.max(...stats.vehicleStats.map((v) => v.totalCost), 1) : 1;

  return (
    <div className="h-full overflow-y-auto" style={{ animation: "screenin 0.35s cubic-bezier(0.32,0.72,0,1)" }}>
      <div className="mx-auto max-w-[1280px] px-8 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">Dashboard</h1>
            <p className="mt-0.5 text-[14px] text-white/50">Analiza kosztów i spalania Twoich pojazdów</p>
          </div>
          <select
            value={selectedYear}
            onChange={(e) => onChangeYear(parseInt(e.target.value, 10))}
            className="appearance-none rounded-full border-[0.5px] border-white/[0.12] bg-[rgba(120,120,128,0.24)] px-4 py-2 text-[14px] font-semibold text-[#FF9F0A] backdrop-blur-lg"
          >
            {years.map((y) => (
              <option key={y} value={y} className="bg-[#1c1c1e] text-white">
                {y}
              </option>
            ))}
          </select>
        </div>

        {vehicles.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            <button
              onClick={() => onChangeVehicle("all")}
              className="rounded-full px-4 py-2 text-[13px] font-semibold transition-colors"
              style={{
                background: selectedVehicle === "all" ? "#FF9F0A" : "rgba(120,120,128,0.24)",
                color: selectedVehicle === "all" ? "#000" : "#fff",
              }}
            >
              Wszystkie pojazdy
            </button>
            {vehicles.map((v) => (
              <button
                key={v.id}
                onClick={() => onChangeVehicle(v.id)}
                className="flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors"
                style={{
                  background: selectedVehicle === v.id ? "#FF9F0A" : "rgba(120,120,128,0.24)",
                  color: selectedVehicle === v.id ? "#000" : "#fff",
                }}
              >
                <VehicleLogo brand={v.brand} size={16} colorHex={selectedVehicle === v.id ? "000000" : "FFFFFF"} />
                {v.brand} {v.model}
              </button>
            ))}
          </div>
        )}

        {vehicles.length === 0 ? (
          <GlassCard className="mt-10 px-8 py-16 text-center">
            <div className="text-[17px] font-semibold">Brak pojazdów</div>
            <div className="mt-1 text-[14px] text-white/60">Dodaj pojazd w aplikacji mobilnej, aby zobaczyć tu analizy.</div>
          </GlassCard>
        ) : (
          stats && (
            <>
              {fuelPrices && (
                <div className="mb-5">
                  <GlassCard className="px-5 py-4">
                    <div className="text-[12px] font-semibold uppercase tracking-[0.5px] text-white/60">Średnie ceny paliw</div>
                    <div className="mt-2.5 grid grid-cols-3 gap-4 sm:max-w-[420px]">
                      <div>
                        <div className="text-[13px] text-white/60">Pb95</div>
                        <div className="mt-0.5 text-[18px] font-semibold">
                          {fuelPrices.benzyna95 != null ? `${fmtDecimal(fuelPrices.benzyna95)} zł` : "—"}
                        </div>
                      </div>
                      <div>
                        <div className="text-[13px] text-white/60">ON</div>
                        <div className="mt-0.5 text-[18px] font-semibold">
                          {fuelPrices.diesel != null ? `${fmtDecimal(fuelPrices.diesel)} zł` : "—"}
                        </div>
                      </div>
                      <div>
                        <div className="text-[13px] text-white/60">LPG</div>
                        <div className="mt-0.5 text-[18px] font-semibold">
                          {fuelPrices.lpg != null ? `${fmtDecimal(fuelPrices.lpg)} zł` : "—"}
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                </div>
              )}

              <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <GlassCard className="p-5">
                  <div className="text-[13px] text-white/60">Łączny koszt</div>
                  <div className="mt-1.5 text-[30px] font-bold tabular-nums text-[#FF9F0A]">
                    {fmtN(Math.round(stats.totalCost))}
                    <span className="text-[16px] font-medium text-white/50"> zł</span>
                  </div>
                </GlassCard>
                <GlassCard className="p-5">
                  <div className="text-[13px] text-white/60">Łącznie litrów</div>
                  <div className="mt-1.5 text-[30px] font-bold tabular-nums">
                    {fmtN(Math.round(stats.totalLiters))}
                    <span className="text-[16px] font-medium text-white/50"> l</span>
                  </div>
                </GlassCard>
                <GlassCard className="p-5">
                  <div className="text-[13px] text-white/60">Śr. spalanie</div>
                  <div className="mt-1.5 text-[30px] font-bold tabular-nums">
                    {stats.avgConsumption != null ? fmtDecimal(stats.avgConsumption, 1) : "—"}
                    <span className="text-[16px] font-medium text-white/50"> l/100</span>
                  </div>
                </GlassCard>
                <GlassCard className="p-5">
                  <div className="text-[13px] text-white/60">Dystans</div>
                  <div className="mt-1.5 text-[30px] font-bold tabular-nums">
                    {fmtN(stats.totalDistance)}
                    <span className="text-[16px] font-medium text-white/50"> km</span>
                  </div>
                </GlassCard>
              </div>

              <GlassCard className="mb-5 p-5">
                <div className="mb-3 text-[15px] font-semibold">Podsumowanie miesiąca</div>
                <MonthOverview
                  stats={stats}
                  month={pickedMonth ?? defaultMonth(stats)}
                  onChangeMonth={setPickedMonth}
                  showVehicles={selectedVehicle === "all" && stats.vehicleStats.length > 1}
                  wide
                />
              </GlassCard>

              <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <GlassCard className="p-5">
                  <div className="text-[15px] font-semibold">Koszty miesięczne</div>
                  <InteractiveChart
                    points={stats.months.map((m) => ({ label: m.month, value: m.cost }))}
                    color="#FF9F0A"
                    type="bar"
                    formatValue={(v) => `${fmtDecimal(v, 0)} zł`}
                  />
                </GlassCard>

                <GlassCard className="p-5">
                  <div className="text-[15px] font-semibold">Dystans miesięczny</div>
                  <InteractiveChart
                    points={stats.months.map((m) => ({ label: m.month, value: m.distance }))}
                    color="#0A84FF"
                    type="bar"
                    formatValue={(v) => `${fmtN(v)} km`}
                  />
                </GlassCard>

                <GlassCard className="p-5">
                  <div className="text-[15px] font-semibold">
                    Spalanie w czasie <span className="text-[13px] font-normal text-white/50">l/100 km</span>
                  </div>
                  <InteractiveChart
                    points={stats.months.map((m) => ({ label: m.month, value: m.consumption }))}
                    color="#FF9F0A"
                    type="line"
                    formatValue={(v) => `${fmtDecimal(v, 1)} l/100`}
                  />
                </GlassCard>

                {hasLpgVehicle ? (
                  <>
                    <GlassCard className="p-5">
                      <div className="text-[15px] font-semibold">
                        Cena za litr — LPG <span className="text-[13px] font-normal text-white/50">wg tankowań</span>
                      </div>
                      <InteractiveChart
                        points={lpgPricePoints}
                        color={FUEL_FG.lpg}
                        type="line"
                        formatValue={(v) => `${fmtDecimal(v)} zł`}
                      />
                    </GlassCard>

                    <GlassCard className="p-5">
                      <div className="text-[15px] font-semibold">
                        Cena za litr — Benzyna <span className="text-[13px] font-normal text-white/50">wg tankowań</span>
                      </div>
                      <InteractiveChart
                        points={benzynaPricePoints}
                        color={FUEL_FG.benzyna}
                        type="line"
                        formatValue={(v) => `${fmtDecimal(v)} zł`}
                      />
                    </GlassCard>
                  </>
                ) : (
                  <GlassCard className="p-5">
                    <div className="text-[15px] font-semibold">
                      Cena za litr <span className="text-[13px] font-normal text-white/50">wg tankowań</span>
                    </div>
                    <InteractiveChart points={pricePoints} color="#30D158" type="line" formatValue={(v) => `${fmtDecimal(v)} zł`} />
                  </GlassCard>
                )}
              </div>

              <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <GlassCard className="p-5">
                  <div className="mb-1 text-[15px] font-semibold">Koszt wg rodzaju paliwa</div>
                  <DonutChart segments={donutSegments} formatValue={(v) => `${fmtDecimal(v, 0)} zł`} />
                </GlassCard>

                {selectedVehicle === "all" && stats.vehicleStats.length > 1 && (
                  <GlassCard className="p-5">
                    <div className="mb-3 text-[15px] font-semibold">Porównanie pojazdów</div>
                    <div className="flex flex-col gap-3">
                      {[...stats.vehicleStats]
                        .sort((a, b) => b.totalCost - a.totalCost)
                        .map((v) => (
                          <div key={v.id}>
                            <div className="mb-1 flex items-center justify-between text-[13px]">
                              <span className="font-medium">{v.name}</span>
                              <span className="tabular-nums text-white/60">
                                {v.totalCost.toFixed(0)} zł · {v.avgConsumption != null ? `${fmtDecimal(v.avgConsumption, 1)} l/100` : "—"}
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-white/[0.08]">
                              <div
                                className="h-full rounded-full bg-[#FF9F0A]"
                                style={{ width: `${Math.max((v.totalCost / maxVehicleCost) * 100, v.totalCost > 0 ? 2 : 0)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                    </div>
                  </GlassCard>
                )}
              </div>

              <GlassCard className="p-5">
                <div className="mb-3 text-[15px] font-semibold">
                  Historia tankowań <span className="text-[13px] font-normal text-white/50">({scopedEntries.length})</span>
                </div>
                <EntriesTable entries={scopedEntries} vehicleNameById={vehicleNameById} showVehicleColumn={selectedVehicle === "all"} />
              </GlassCard>
            </>
          )
        )}
      </div>
    </div>
  );
}
