import { NextResponse } from "next/server";
import { AUTH_COOKIE, AUTH_COOKIE_MAX_AGE, getAppPassword, safeEqual, sessionToken } from "@/lib/auth";

export async function POST(request: Request) {
    const password = getAppPassword();
    if (!password) {
        return NextResponse.json({ error: "Brak sekretu APP_PASSWORD." }, { status: 503 });
    }

    let input = "";
    try {
        const body = await request.json();
        if (typeof body?.password === "string") input = body.password;
    } catch {}

    const expected = await sessionToken(password);
    if (!safeEqual(await sessionToken(input), expected)) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        return NextResponse.json({ error: "Nieprawidłowe hasło." }, { status: 401 });
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(AUTH_COOKIE, expected, {
        httpOnly: true,
        secure: process.env.NODE_ENV !== "development",
        sameSite: "lax",
        path: "/",
        maxAge: AUTH_COOKIE_MAX_AGE,
    });
    return response;
}
