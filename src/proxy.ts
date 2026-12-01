import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, getAppPassword, isValidSession } from "@/lib/auth";

const OLD_HOST = "dziennikpaliwowy.vercel.app";
const NEW_HOST = "dp.solofifi.pl";

const PUBLIC_PATHS = new Set([
  "/login",
  "/api/login",
  "/manifest.json",
  "/sw.js",
  "/icon",
  "/apple-icon",
  "/icon-192.svg",
  "/icon-512.svg",
  "/favicon.ico",
]);

export async function proxy(request: NextRequest) {
  const host = request.headers.get("host");

  if (host === OLD_HOST) {
    const url = new URL(request.url);
    url.protocol = "https";
    url.host = NEW_HOST;
    url.port = "";
    return NextResponse.redirect(url, 308);
  }

  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const password = getAppPassword();
  if (!password) {
    if (process.env.NODE_ENV === "development") return NextResponse.next();
    return new NextResponse("Brak sekretu APP_PASSWORD.", { status: 503 });
  }

  if (await isValidSession(request.cookies.get(AUTH_COOKIE)?.value, password)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Wymagane logowanie." }, { status: 401 });
  }

  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: "/((?!_next/static|_next/image).*)",
};
