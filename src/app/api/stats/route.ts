import { NextRequest, NextResponse } from "next/server";
import { readDbAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    const vehicleId = request.nextUrl.searchParams.get("vehicleId");

    try {
        const db = await readDbAsync();

        const vehicles = vehicleId
            ? db.vehicles.filter((v) => v.id === vehicleId)
            : db.vehicles;
        const vehicleIds = new Set(vehicles.map((v) => v.id));

        const entries = db.fuelEntries.filter((e) => vehicleIds.has(e.vehicleId));
        const trips = db.trips.filter((t) => vehicleIds.has(t.vehicleId));

        const totalCost = entries.reduce((sum, e) => sum + e.totalCost, 0);
        const totalLiters = entries.reduce((sum, e) => sum + e.liters, 0);
        const totalDistance = trips.reduce((sum, t) => sum + t.distanceKm, 0);
        const entriesWithConsumption = entries.filter((e) => e.consumption !== null);
        const avgConsumption = entriesWithConsumption.length > 0
            ? entriesWithConsumption.reduce((sum, e) => sum + e.consumption!, 0) / entriesWithConsumption.length
            : null;
        const avgPricePerLiter = entries.length > 0
            ? entries.reduce((sum, e) => sum + e.pricePerLiter, 0) / entries.length
            : null;

        const now = new Date();
        const months: { month: string; cost: number; liters: number; consumption: number | null; entries: number }[] = [];

        for (let i = 11; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            const monthLabel = d.toLocaleDateString("pl-PL", { month: "short", year: "2-digit" });

            const monthEntries = entries.filter((e) => e.date.startsWith(monthKey));
            const monthCost = monthEntries.reduce((sum, e) => sum + e.totalCost, 0);
            const monthLiters = monthEntries.reduce((sum, e) => sum + e.liters, 0);
            const monthConsumptionEntries = monthEntries.filter((e) => e.consumption !== null);
            const monthConsumption = monthConsumptionEntries.length > 0
                ? monthConsumptionEntries.reduce((sum, e) => sum + e.consumption!, 0) / monthConsumptionEntries.length
                : null;

            months.push({
                month: monthLabel,
                cost: Math.round(monthCost * 100) / 100,
                liters: Math.round(monthLiters * 100) / 100,
                consumption: monthConsumption !== null ? Math.round(monthConsumption * 100) / 100 : null,
                entries: monthEntries.length,
            });
        }

        const vehicleStats = vehicles.map((v) => {
            const vEntries = entries.filter((e) => e.vehicleId === v.id);
            const vTrips = trips.filter((t) => t.vehicleId === v.id);
            const vConsumption = vEntries.filter((e) => e.consumption !== null);
            return {
                id: v.id,
                name: `${v.brand} ${v.model}`,
                totalCost: Math.round(vEntries.reduce((sum, e) => sum + e.totalCost, 0) * 100) / 100,
                totalLiters: Math.round(vEntries.reduce((sum, e) => sum + e.liters, 0) * 100) / 100,
                totalDistance: Math.round(vTrips.reduce((sum, t) => sum + t.distanceKm, 0) * 100) / 100,
                avgConsumption: vConsumption.length > 0
                    ? Math.round((vConsumption.reduce((sum, e) => sum + e.consumption!, 0) / vConsumption.length) * 100) / 100
                    : null,
                entryCount: vEntries.length,
            };
        });

        return NextResponse.json({
            totalCost: Math.round(totalCost * 100) / 100,
            totalLiters: Math.round(totalLiters * 100) / 100,
            totalDistance: Math.round(totalDistance * 100) / 100,
            avgConsumption: avgConsumption !== null ? Math.round(avgConsumption * 100) / 100 : null,
            avgPricePerLiter: avgPricePerLiter !== null ? Math.round(avgPricePerLiter * 100) / 100 : null,
            totalEntries: entries.length,
            totalTrips: trips.length,
            months,
            vehicleStats,
        });
    } catch (error) {
        console.error("GET /api/stats error:", error);
        return NextResponse.json({ error: "Błąd serwera." }, { status: 500 });
    }
}
