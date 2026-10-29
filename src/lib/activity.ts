import type { Vehicle } from "./types";

const INACTIVE_AFTER_DAYS = 30;

export function isVehicleInactive(vehicle: Vehicle, lastActivity: string | null, now: number): boolean {
    const dates = [vehicle.createdAt, vehicle.unlockedAt, lastActivity];
    const lastActivityAt = Math.max(...dates.map((d) => (d ? Date.parse(d) : 0)).filter((t) => !Number.isNaN(t)));
    return now - lastActivityAt > INACTIVE_AFTER_DAYS * 86400000;
}
