import { Database } from "./types";

const DEFAULT_DB: Database = {
    vehicles: [],
    fuelEntries: [],
    trips: [],
    favoriteRoutes: [],
    reminders: [],
};

const DB_KEY = "dzienniczek_db";

function isUpstashConfigured(): boolean {
    return !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function redisGet(): Promise<Database | null> {
    const url = process.env.KV_REST_API_URL!;
    const token = process.env.KV_REST_API_TOKEN!;

    const res = await fetch(`${url}/get/${DB_KEY}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
    });

    if (!res.ok) {
        console.error("Upstash GET error:", res.status, await res.text());
        return null;
    }

    const json = await res.json();
    if (!json.result) return null;

    const data = typeof json.result === "string" ? JSON.parse(json.result) : json.result;
    return data as Database;
}

async function redisSet(db: Database): Promise<void> {
    const url = process.env.KV_REST_API_URL!;
    const token = process.env.KV_REST_API_TOKEN!;

    const res = await fetch(`${url}/set/${DB_KEY}`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(db),
        cache: "no-store",
    });

    if (!res.ok) {
        const text = await res.text();
        console.error("Upstash SET error:", res.status, text);
        throw new Error(`Upstash SET failed: ${res.status} ${text}`);
    }
}

export async function readDbAsync(): Promise<Database> {
    if (isUpstashConfigured()) {
        try {
            const data = await redisGet();
            if (!data) return { ...DEFAULT_DB };
            if (!data.trips) data.trips = [];
            if (!data.favoriteRoutes) data.favoriteRoutes = [];
            if (!data.reminders) data.reminders = [];
            return data;
        } catch (error) {
            console.error("Redis read error:", error);
            return { ...DEFAULT_DB };
        }
    }

    try {
        const fs = await import("fs");
        const path = await import("path");
        const dbPath = path.join(process.cwd(), "data", "db.json");
        const raw = fs.readFileSync(dbPath, "utf-8");
        const data = JSON.parse(raw);
        if (!data.trips) data.trips = [];
        if (!data.favoriteRoutes) data.favoriteRoutes = [];
        if (!data.reminders) data.reminders = [];
        return data as Database;
    } catch {
        return { ...DEFAULT_DB };
    }
}

export async function writeDbAsync(db: Database): Promise<void> {
    if (isUpstashConfigured()) {
        await redisSet(db);
        return;
    }

    const fs = await import("fs");
    const path = await import("path");
    const dbPath = path.join(process.cwd(), "data", "db.json");
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf-8");
}
