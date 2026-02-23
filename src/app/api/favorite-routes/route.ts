import { NextRequest, NextResponse } from "next/server";
import { readDbAsync, writeDbAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    const vehicleId = request.nextUrl.searchParams.get("vehicleId");

    if (!vehicleId) {
        return NextResponse.json(
            { error: "Parametr vehicleId jest wymagany." },
            { status: 400 }
        );
    }

    try {
        const db = await readDbAsync();
        const routes = db.favoriteRoutes
            .filter((r) => r.vehicleId === vehicleId)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return NextResponse.json(routes);
    } catch (error) {
        console.error("GET /api/favorite-routes error:", error);
        return NextResponse.json({ error: "Błąd serwera." }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { vehicleId, name, points } = body;

        if (!vehicleId || !name || !points || !Array.isArray(points) || points.length < 2) {
            return NextResponse.json(
                { error: "Nazwa i co najmniej 2 punkty trasy są wymagane." },
                { status: 400 }
            );
        }

        const db = await readDbAsync();
        const route = {
            id: crypto.randomUUID(),
            vehicleId,
            name: name.trim(),
            points,
            createdAt: new Date().toISOString(),
        };

        db.favoriteRoutes.push(route);
        await writeDbAsync(db);

        return NextResponse.json(route, { status: 201 });
    } catch (error) {
        console.error("POST /api/favorite-routes error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
