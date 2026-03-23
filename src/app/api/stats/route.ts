import { NextRequest, NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    const vehicleId = request.nextUrl.searchParams.get("vehicleId");
    const yearParam = request.nextUrl.searchParams.get("year");
    const year = yearParam ? parseInt(yearParam, 10) : new Date().getFullYear();

    try {
        const db = await readDbAsync();

        const vehicles = vehicleId
            ? db.vehicles.filter((v) => v.id === vehicleId)
            : db.vehicles;
        const vehicleIds = new Set(vehicles.map((v) => v.id));

        const allEntries = db.fuelEntries
            .filter((e) => vehicleIds.has(e.vehicleId))
            .sort((a, b) => a.odometer - b.odometer);

        const yearEntries = allEntries.filter((e) => {
            const entryYear = new Date(e.date).getFullYear();
            return entryYear === year;
        });

        const trips = db.trips.filter((t) => vehicleIds.has(t.vehicleId));

        const totalCost = yearEntries.reduce((sum, e) => sum + e.totalCost, 0);
        const totalLiters = yearEntries.reduce((sum, e) => sum + e.liters, 0);
        const entriesWithConsumption = yearEntries.filter((e) => e.consumption !== null);
        const avgConsumption = entriesWithConsumption.length > 0
            ? entriesWithConsumption.reduce((sum, e) => sum + e.consumption!, 0) / entriesWithConsumption.length
            : null;
        const avgPricePerLiter = yearEntries.length > 0
            ? yearEntries.reduce((sum, e) => sum + e.pricePerLiter, 0) / yearEntries.length
            : null;

        const monthlyDistance: Record<string, number> = {};

        for (const vId of vehicleIds) {
            const vEntries = allEntries
                .filter((e) => e.vehicleId === vId)
                .sort((a, b) => a.odometer - b.odometer);

            for (let i = 1; i < vEntries.length; i++) {
                const prev = vEntries[i - 1];
                const curr = vEntries[i];
                const dist = curr.odometer - prev.odometer;
                if (dist <= 0) continue;

                const entryDate = new Date(curr.date);
                const entryYear = entryDate.getFullYear();
                if (entryYear !== year) continue;

                const monthKey = `${entryYear}-${String(entryDate.getMonth() + 1).padStart(2, "0")}`;
                monthlyDistance[monthKey] = (monthlyDistance[monthKey] || 0) + dist;
            }
        }

        const totalDistance = Object.values(monthlyDistance).reduce((sum, d) => sum + d, 0);

        const months: { month: string; cost: number; liters: number; consumption: number | null; entries: number; distance: number }[] = [];

        for (let m = 0; m < 12; m++) {
            const d = new Date(year, m, 1);
            const monthKey = `${year}-${String(m + 1).padStart(2, "0")}`;
            const monthLabel = d.toLocaleDateString("pl-PL", { month: "short" });

            const monthEntries = yearEntries.filter((e) => e.date.startsWith(monthKey));
            const monthCost = monthEntries.reduce((sum, e) => sum + e.totalCost, 0);
            const monthLiters = monthEntries.reduce((sum, e) => sum + e.liters, 0);
            const monthConsumptionEntries = monthEntries.filter((e) => e.consumption !== null);
            const monthConsumption = monthConsumptionEntries.length > 0
                ? monthConsumptionEntries.reduce((sum, e) => sum + e.consumption!, 0) / monthConsumptionEntries.length
                : null;
            const distance = monthlyDistance[monthKey] || 0;

            months.push({
                month: monthLabel,
                cost: Math.round(monthCost * 100) / 100,
                liters: Math.round(monthLiters * 100) / 100,
                consumption: monthConsumption !== null ? Math.round(monthConsumption * 100) / 100 : null,
                entries: monthEntries.length,
                distance: Math.round(distance),
            });
        }

        const vehicleStats = vehicles.map((v) => {
            const vYearEntries = yearEntries.filter((e) => e.vehicleId === v.id);
            const vConsumption = vYearEntries.filter((e) => e.consumption !== null);

            const vAllEntries = allEntries
                .filter((e) => e.vehicleId === v.id)
                .sort((a, b) => a.odometer - b.odometer);
            let vDistance = 0;
            for (let i = 1; i < vAllEntries.length; i++) {
                const prev = vAllEntries[i - 1];
                const curr = vAllEntries[i];
                const entryYear = new Date(curr.date).getFullYear();
                if (entryYear === year) {
                    const dist = curr.odometer - prev.odometer;
                    if (dist > 0) vDistance += dist;
                }
            }

            return {
                id: v.id,
                name: `${v.brand} ${v.model}`,
                totalCost: Math.round(vYearEntries.reduce((sum, e) => sum + e.totalCost, 0) * 100) / 100,
                totalLiters: Math.round(vYearEntries.reduce((sum, e) => sum + e.liters, 0) * 100) / 100,
                totalDistance: Math.round(vDistance),
                avgConsumption: vConsumption.length > 0
                    ? Math.round((vConsumption.reduce((sum, e) => sum + e.consumption!, 0) / vConsumption.length) * 100) / 100
                    : null,
                entryCount: vYearEntries.length,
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
            totalTrips: trips.filter((t) => new Date(t.date).getFullYear() === year).length,
            months,
            vehicleStats,
        });
    } catch (error) {
        console.error("GET /api/stats error:", error);
        return NextResponse.json({ error: "Błąd serwera." }, { status: 500 });
    }
}
