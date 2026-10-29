import { NextRequest, NextResponse } from "next/server";
import { readGarageAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    const vehicleIds = request.nextUrl.searchParams.get("vehicleIds")?.split(",").filter(Boolean) ?? [];

    try {
        return NextResponse.json(await readGarageAsync(vehicleIds));
    } catch (error) {
        console.error("GET /api/garage error:", error);
        return NextResponse.json(
            { error: "Błąd serwera przy pobieraniu danych garażu." },
            { status: 500 }
        );
    }
}
