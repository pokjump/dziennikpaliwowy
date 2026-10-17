import { connection } from "next/server";
import { readGarageAsync } from "./db";
import type { GarageData } from "./types";

export async function loadInitialGarage(): Promise<GarageData | null> {
    await connection();
    try {
        return await readGarageAsync();
    } catch (error) {
        console.error("SSR garage load error:", error);
        return null;
    }
}
