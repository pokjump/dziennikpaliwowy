"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Stats {
    year: number;
    availableYears: number[];
    totalCost: number;
    totalLiters: number;
    totalDistance: number;
    avgConsumption: number | null;
    avgPricePerLiter: number | null;
    totalEntries: number;
    totalTrips: number;
    months: {
        month: string;
        cost: number;
        liters: number;
        consumption: number | null;
        entries: number;
        distance: number;
    }[];
    vehicleStats: {
        id: string;
        name: string;
        totalCost: number;
        totalLiters: number;
        totalDistance: number;
        avgConsumption: number | null;
        entryCount: number;
    }[];
}

interface Vehicle {
    id: string;
    brand: string;
    model: string;
}

interface FuelPrices {
    benzyna95: number | null;
    diesel: number | null;
    lpg: number | null;
    lastUpdated: string;
}

function MiniBarChart({ data, maxVal, color, labels }: { data: number[]; maxVal: number; color: string; labels?: string[] }) {
    const h = 120;
    const barW = Math.max(12, Math.floor(600 / Math.max(data.length, 1)) - 4);

    return (
        <svg width="100%" height={h} viewBox={`0 0 ${data.length * (barW + 4)} ${h}`} className="overflow-visible">
            {data.map((v, i) => {
                const barH = maxVal > 0 ? (v / maxVal) * (h - 20) : 0;
                return (
                    <g key={i}>
                        <rect
                            x={i * (barW + 4)}
                            y={h - barH}
                            width={barW}
                            height={Math.max(barH, 0)}
                            rx={3}
                            fill={color}
                            opacity={0.8}
                        />
                        {v > 0 && (
                            <text
                                x={i * (barW + 4) + barW / 2}
                                y={h - barH - 4}
                                textAnchor="middle"
                                fontSize="9"
                                fill="currentColor"
                                className="text-muted-foreground"
                            >
                                {v > 100 ? Math.round(v) : v.toFixed(1)}
                            </text>
                        )}
                    </g>
                );
            })}
        </svg>
    );
}

function MiniLineChart({ data, color }: { data: (number | null)[]; color: string }) {
    const h = 120;
    const validData = data.filter((d): d is number => d !== null);
    if (validData.length < 2) return <p className="text-sm text-muted-foreground text-center py-8">Za mało danych</p>;

    const maxVal = Math.max(...validData) * 1.1;
    const minVal = Math.min(...validData) * 0.9;
    const range = maxVal - minVal || 1;
    const w = data.length * 50;

    const points = data.map((v, i) => {
        if (v === null) return null;
        const x = (i / (data.length - 1)) * (w - 20) + 10;
        const y = h - 15 - ((v - minVal) / range) * (h - 30);
        return { x, y, v };
    }).filter(Boolean) as { x: number; y: number; v: number }[];

    const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

    return (
        <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
            <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            {points.map((p, i) => (
                <g key={i}>
                    <circle cx={p.x} cy={p.y} r="4" fill={color} />
                    <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="9" fill="currentColor" className="text-muted-foreground">
                        {p.v.toFixed(1)}
                    </text>
                </g>
            ))}
        </svg>
    );
}

export default function DashboardPage() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [selectedVehicle, setSelectedVehicle] = useState<string>("all");
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
    const [fuelPrices, setFuelPrices] = useState<FuelPrices | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchStats = useCallback(async (vehicleId?: string, year?: number) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (vehicleId && vehicleId !== "all") params.set("vehicleId", vehicleId);
            if (year) params.set("year", String(year));
            const url = `/api/stats${params.toString() ? `?${params}` : ""}`;
            const res = await fetch(url);
            const data = await res.json();
            setStats(data);
            if (data.availableYears && !data.availableYears.includes(selectedYear)) {
                setSelectedYear(data.availableYears[0] || new Date().getFullYear());
            }
        } catch (err) {
            console.error("Stats fetch error:", err);
        } finally {
            setLoading(false);
        }
    }, [selectedYear]);

    useEffect(() => {
        fetch("/api/vehicles").then((r) => r.json()).then((data) => setVehicles(data));
        fetch("/api/fuel-prices").then((r) => r.json()).then((data) => setFuelPrices(data));
        fetchStats(selectedVehicle, selectedYear);
    }, []);

    useEffect(() => {
        fetchStats(selectedVehicle, selectedYear);
    }, [selectedVehicle, selectedYear, fetchStats]);

    if (loading && !stats) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-400 border-t-transparent" />
            </div>
        );
    }

    const monthLabels = stats?.months.map((m) => m.month) || [];
    const costData = stats?.months.map((m) => m.cost) || [];
    const consumptionData = stats?.months.map((m) => m.consumption) || [];
    const distanceData = stats?.months.map((m) => m.distance) || [];
    const maxCost = Math.max(...costData, 1);
    const maxDistance = Math.max(...distanceData, 1);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                    <h1 className="text-2xl font-bold">📊 Dashboard {stats?.year || selectedYear}</h1>
                    <p className="text-sm text-muted-foreground">Statystyki i koszty paliwa</p>
                </div>
                <div className="flex items-center gap-2">
                    {stats?.availableYears && stats.availableYears.length > 0 && (
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                        >
                            {stats.availableYears.map((y) => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    )}
                    {vehicles.length > 1 && (
                        <select
                            value={selectedVehicle}
                            onChange={(e) => setSelectedVehicle(e.target.value)}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                        >
                            <option value="all">Wszystkie pojazdy</option>
                            {vehicles.map((v) => (
                                <option key={v.id} value={v.id}>
                                    {v.brand} {v.model}
                                </option>
                            ))}
                        </select>
                    )}
                </div>
            </div>

            {fuelPrices && (
                <Card className="border-emerald-500/20 bg-emerald-500/5">
                    <CardContent className="py-3 px-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <span className="text-sm font-medium text-emerald-400">⛽ Średnie ceny paliw</span>
                            <div className="flex gap-4 text-sm">
                                {fuelPrices.benzyna95 && (
                                    <span>Pb95: <strong className="text-foreground">{fuelPrices.benzyna95.toFixed(2)} zł</strong></span>
                                )}
                                {fuelPrices.diesel && (
                                    <span>ON: <strong className="text-foreground">{fuelPrices.diesel.toFixed(2)} zł</strong></span>
                                )}
                                {fuelPrices.lpg && (
                                    <span>LPG: <strong className="text-foreground">{fuelPrices.lpg.toFixed(2)} zł</strong></span>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {stats && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Card>
                        <CardContent className="py-4 px-4 text-center">
                            <p className="text-2xl font-bold text-emerald-400">{stats.totalCost.toFixed(0)}<span className="text-sm font-normal text-muted-foreground"> zł</span></p>
                            <p className="text-xs text-muted-foreground mt-1">Łączny koszt</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="py-4 px-4 text-center">
                            <p className="text-2xl font-bold text-cyan-400">{stats.totalLiters.toFixed(0)}<span className="text-sm font-normal text-muted-foreground"> L</span></p>
                            <p className="text-xs text-muted-foreground mt-1">Łącznie litrów</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="py-4 px-4 text-center">
                            <p className="text-2xl font-bold text-purple-400">{stats.avgConsumption ? stats.avgConsumption.toFixed(1) : "—"}<span className="text-sm font-normal text-muted-foreground"> L/100</span></p>
                            <p className="text-xs text-muted-foreground mt-1">Śr. spalanie</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="py-4 px-4 text-center">
                            <p className="text-2xl font-bold text-orange-400">{stats.totalDistance.toLocaleString("pl-PL")}<span className="text-sm font-normal text-muted-foreground"> km</span></p>
                            <p className="text-xs text-muted-foreground mt-1">Przejechany dystans</p>
                        </CardContent>
                    </Card>
                </div>
            )}

            {stats && (
                <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">💰 Koszty miesięczne</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <MiniBarChart data={costData} maxVal={maxCost} color="#10b981" />
                                <div className="flex justify-between mt-2">
                                    {monthLabels.map((label, i) => (
                                        <span key={i} className="text-[9px] text-muted-foreground" style={{ width: `${100 / monthLabels.length}%`, textAlign: "center" }}>
                                            {label}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">🛣️ Dystans miesięczny (km)</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <MiniBarChart data={distanceData} maxVal={maxDistance} color="#f59e0b" />
                                <div className="flex justify-between mt-2">
                                    {monthLabels.map((label, i) => (
                                        <span key={i} className="text-[9px] text-muted-foreground" style={{ width: `${100 / monthLabels.length}%`, textAlign: "center" }}>
                                            {label}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="md:col-span-2">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">⛽ Spalanie w czasie (L/100km)</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <MiniLineChart data={consumptionData} color="#8b5cf6" />
                                <div className="flex justify-between mt-2">
                                    {monthLabels.map((label, i) => (
                                        <span key={i} className="text-[9px] text-muted-foreground" style={{ width: `${100 / monthLabels.length}%`, textAlign: "center" }}>
                                            {label}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {stats && stats.vehicleStats.length > 1 && (
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">🚗 Porównanie pojazdów</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {stats.vehicleStats.map((v) => (
                                <div key={v.id} className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                                    <div>
                                        <p className="font-medium text-sm">{v.name}</p>
                                        <p className="text-xs text-muted-foreground">{v.entryCount} tankowań · {v.totalDistance.toLocaleString("pl-PL")} km</p>
                                    </div>
                                    <div className="flex gap-4 text-right">
                                        <div>
                                            <p className="text-sm font-bold text-emerald-400">{v.totalCost.toFixed(0)} zł</p>
                                            <p className="text-[10px] text-muted-foreground">koszt</p>
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-purple-400">{v.avgConsumption ? `${v.avgConsumption} L/100` : "—"}</p>
                                            <p className="text-[10px] text-muted-foreground">spalanie</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {stats && (
                <div className="grid grid-cols-3 gap-3">
                    <Card>
                        <CardContent className="py-3 px-4 text-center">
                            <p className="text-lg font-bold">{stats.totalEntries}</p>
                            <p className="text-[10px] text-muted-foreground">Tankowań</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="py-3 px-4 text-center">
                            <p className="text-lg font-bold">{stats.totalTrips}</p>
                            <p className="text-[10px] text-muted-foreground">Podróży</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="py-3 px-4 text-center">
                            <p className="text-lg font-bold">{stats.avgPricePerLiter ? `${stats.avgPricePerLiter.toFixed(2)} zł` : "—"}</p>
                            <p className="text-[10px] text-muted-foreground">Śr. cena/L</p>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
