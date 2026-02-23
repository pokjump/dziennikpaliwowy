import { NextResponse } from "next/server";
import { readDbAsync, writeDbAsync } from "@/lib/db";

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const db = await readDbAsync();

        const index = db.favoriteRoutes.findIndex((r) => r.id === id);
        if (index === -1) {
            return NextResponse.json(
                { error: "Trasa nie została znaleziona." },
                { status: 404 }
            );
        }

        db.favoriteRoutes.splice(index, 1);
        await writeDbAsync(db);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("DELETE /api/favorite-routes/[id] error:", error);
        return NextResponse.json(
            { error: `Błąd serwera: ${error instanceof Error ? error.message : "nieznany"}` },
            { status: 500 }
        );
    }
}
