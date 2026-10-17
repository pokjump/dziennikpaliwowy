import type { FuelEntry, OdometerReading, Vehicle } from "./types";

const INACTIVE_AFTER_DAYS = 30;

export function isVehicleInactive(
    vehicle: Vehicle,
    entries: FuelEntry[] = [],
    readings: OdometerReading[] = [],
    now: number
): boolean {
    const dates = [
        vehicle.createdAt,
        vehicle.unlockedAt,
        ...entries.map((e) => e.date),
        ...readings.map((r) => r.date),
    ];
    const lastActivity = Math.max(...dates.map((d) => (d ? Date.parse(d) : 0)).filter((t) => !Number.isNaN(t)));
    return now - lastActivity > INACTIVE_AFTER_DAYS * 86400000;
}
