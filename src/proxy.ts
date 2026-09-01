import { NextResponse, type NextRequest } from "next/server";

const OLD_HOST = "dziennikpaliwowy.vercel.app";
const NEW_HOST = "dp.solofifi.pl";

export function proxy(request: NextRequest) {
  const host = request.headers.get("host");

  if (host === OLD_HOST) {
    const url = new URL(request.url);
    url.protocol = "https";
    url.host = NEW_HOST;
    url.port = "";
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/:path*",
};
