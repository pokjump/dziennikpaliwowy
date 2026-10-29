import { NextRequest, NextResponse } from "next/server";
import { readFuelHistoryAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    const vehicleId = request.nextUrl.searchParams.get("vehicleId");
    const vehicleIdsParam = request.nextUrl.searchParams.get("vehicleIds");
    const yearParam = request.nextUrl.searchParams.get("year");
    const year = yearParam ? parseInt(yearParam, 10) : new Date().getFullYear();

    try {
        const scope = vehicleId ? [vehicleId] : vehicleIdsParam ? vehicleIdsParam.split(",") : null;
        const { vehicles, fuelEntries } = await readFuelHistoryAsync(scope);
        const vehicleIds = new Set(vehicles.map((v) => v.id));
        const allEntries = fuelEntries.filter((e) => vehicleIds.has(e.vehicleId));

        const yearEntries = allEntries.filter((e) => {
            const entryYear = new Date(e.date).getFullYear();
            return entryYear === year;
        });

        const totalCost = yearEntries.reduce((sum, e) => sum + e.totalCost, 0);
        const totalLiters = yearEntries.reduce((sum, e) => sum + e.liters, 0);
        const entriesWithConsumption = yearEntries.filter((e) => e.consumption !== null);
        const avgConsumption = entriesWithConsumption.length > 0
            ? entriesWithConsumption.reduce((sum, e) => sum + e.consumption!, 0) / entriesWithConsumption.length
            : null;
        const avgPricePerLiter = yearEntries.length > 0
            ? yearEntries.reduce((sum, e) => sum + e.pricePerLiter, 0) / yearEntries.length
            : null;

        const distanceByVehicleMonth: Record<string, Record<string, number>> = {};
        for (const vId of vehicleIds) {
            const monthly: Record<string, number> = (distanceByVehicleMonth[vId] = {});
            const vEntries = allEntries.filter((e) => e.vehicleId === vId);
            for (let i = 1; i < vEntries.length; i++) {
                const dist = vEntries[i].odometer - vEntries[i - 1].odometer;
                if (dist <= 0) continue;
                const monthKey = vEntries[i].date.slice(0, 7);
                monthly[monthKey] = (monthly[monthKey] || 0) + dist;
            }
        }

        const round2 = (n: number) => Math.round(n * 100) / 100;
        const average = (values: number[]) =>
            values.length > 0 ? values.reduce((sum, v) => sum + v, 0) / values.length : null;
        const monthKeyOf = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, "0")}`;

        const summarizeMonth = (y: number, m: number) => {
            const monthKey = monthKeyOf(y, m);
            const monthEntries = allEntries.filter((e) => e.date.startsWith(monthKey));
            const consumption = average(monthEntries.filter((e) => e.consumption !== null).map((e) => e.consumption!));
            const pricePerLiter = average(monthEntries.map((e) => e.pricePerLiter));
            return {
                month: new Date(y, m, 1).toLocaleDateString("pl-PL", { month: "short" }),
                cost: round2(monthEntries.reduce((sum, e) => sum + e.totalCost, 0)),
                liters: round2(monthEntries.reduce((sum, e) => sum + e.liters, 0)),
                entries: monthEntries.length,
                consumption: consumption !== null ? round2(consumption) : null,
                avgPricePerLiter: pricePerLiter !== null ? round2(pricePerLiter) : null,
                distance: Math.round([...vehicleIds].reduce((sum, id) => sum + (distanceByVehicleMonth[id][monthKey] || 0), 0)),
            };
        };

        const months = Array.from({ length: 12 }, (_, m) => summarizeMonth(year, m));
        const previousDecember = summarizeMonth(year - 1, 11);
        const totalDistance = months.reduce((sum, m) => sum + m.distance, 0);

        const vehicleStats = vehicles.map((v) => {
            const vYearEntries = yearEntries.filter((e) => e.vehicleId === v.id);
            const vConsumption = average(vYearEntries.filter((e) => e.consumption !== null).map((e) => e.consumption!));
            const monthly = Array.from({ length: 12 }, (_, m) => {
                const monthKey = monthKeyOf(year, m);
                const monthEntries = vYearEntries.filter((e) => e.date.startsWith(monthKey));
                return {
                    cost: round2(monthEntries.reduce((sum, e) => sum + e.totalCost, 0)),
                    distance: Math.round(distanceByVehicleMonth[v.id][monthKey] || 0),
                    entries: monthEntries.length,
                };
            });

            return {
                id: v.id,
                name: `${v.brand} ${v.model}`,
                totalCost: round2(vYearEntries.reduce((sum, e) => sum + e.totalCost, 0)),
                totalDistance: monthly.reduce((sum, m) => sum + m.distance, 0),
                avgConsumption: vConsumption !== null ? round2(vConsumption) : null,
                entryCount: vYearEntries.length,
                monthly,
            };
        });

        const allYears = new Set<number>();
        allEntries.forEach((e) => allYears.add(new Date(e.date).getFullYear()));
        allYears.add(new Date().getFullYear());
        const availableYears = Array.from(allYears).sort((a, b) => b - a);

        return NextResponse.json({
            year,
            availableYears,
            totalCost: Math.round(totalCost * 100) / 100,
            totalLiters: Math.round(totalLiters * 100) / 100,
            totalDistance: Math.round(totalDistance),
            avgConsumption: avgConsumption !== null ? Math.round(avgConsumption * 100) / 100 : null,
            avgPricePerLiter: avgPricePerLiter !== null ? Math.round(avgPricePerLiter * 100) / 100 : null,
            totalEntries: yearEntries.length,
            months,
            previousDecember,
            vehicleStats,
        });
    } catch (error) {
        console.error("GET /api/stats error:", error);
        return NextResponse.json({ error: "Błąd serwera." }, { status: 500 });
    }
}
