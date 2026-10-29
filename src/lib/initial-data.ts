import { connection } from "next/server";
import { listVehicles, readGarageAsync } from "./db";
import type { GarageData, Vehicle } from "./types";

export async function loadInitialGarage(detailVehicleIds: string[] = []): Promise<GarageData | null> {
    await connection();
    try {
        return await readGarageAsync(detailVehicleIds);
    } catch (error) {
        console.error("SSR garage load error:", error);
        return null;
    }
}

export async function loadInitialVehicles(): Promise<Vehicle[] | null> {
    await connection();
    try {
        return await listVehicles();
    } catch (error) {
        console.error("SSR vehicles load error:", error);
        return null;
    }
}
