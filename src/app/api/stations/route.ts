import { NextRequest, NextResponse } from "next/server";
import { haversineKm } from "@/lib/geo";
import type { FuelStation } from "@/lib/types";

export const dynamic = "force-dynamic";

interface RawStation {
    id: string;
    name: string;
    brand: string;
    lat: number;
    lng: number;
    address: string;
    city: string;
    region: string;
    services: string[];
    opening_hours: string;
}

interface StationsFeed {
    stations: RawStation[];
}

const SOURCE_URL = "https://benzynamapa.pl/data/stations_latest.json";
const CACHE_TTL = 3 * 60 * 60 * 1000;

let cachedStations: RawStation[] | null = null;
let cacheTimestamp = 0;

async function getAllStations(): Promise<RawStation[]> {
    const now = Date.now();
    if (cachedStations && now - cacheTimestamp < CACHE_TTL) {
        return cachedStations;
    }

    const res = await fetch(SOURCE_URL, { cache: "no-store" });
    if (!res.ok) {
        if (cachedStations) return cachedStations;
        throw new Error(`BenzynaMAPA.pl responded ${res.status}`);
    }

    const data: StationsFeed = await res.json();
    cachedStations = data.stations || [];
    cacheTimestamp = now;
    return cachedStations;
}

export async function GET(request: NextRequest) {
    const lat = request.nextUrl.searchParams.get("lat");
    const lon = request.nextUrl.searchParams.get("lon");
    const radius = request.nextUrl.searchParams.get("radius") || "5000";
    const limit = 30;

    const latNum = Number(lat);
    const lonNum = Number(lon);
    const radiusKm = Math.min(Number(radius) || 5000, 20000) / 1000;

    if (!lat || !lon || isNaN(latNum) || isNaN(lonNum)) {
        return NextResponse.json(
            { error: "Parametry lat i lon są wymagane." },
            { status: 400 }
        );
    }

    try {
        const all = await getAllStations();
        const origin = { lat: latNum, lon: lonNum };

        const stations: FuelStation[] = all
            .filter((s) => s.lat != null && s.lng != null)
            .map((s) => ({
                id: s.id,
                lat: s.lat,
                lon: s.lng,
                name: s.name || s.brand || "Stacja paliw",
                brand: s.brand || null,
                address: [s.address, s.city].filter(Boolean).join(", ") || null,
                services: s.services || [],
                is24h: s.opening_hours === "24/7",
                distanceKm: haversineKm(origin, { lat: s.lat, lon: s.lng }),
            }))
            .filter((s) => s.distanceKm <= radiusKm)
            .sort((a, b) => a.distanceKm - b.distanceKm)
            .slice(0, limit);

        return NextResponse.json(stations);
    } catch (error) {
        console.error("GET /api/stations error:", error);
        return NextResponse.json(
            { error: "Nie udało się pobrać listy stacji paliw. Spróbuj ponownie później." },
            { status: 502 }
        );
    }
}
