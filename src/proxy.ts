import { NextResponse, type NextRequest } from "next/server";
import { verifyAccessToken } from "@/lib/jwt";
import { ACCESS_COOKIE } from "@/lib/constants";

const PUBLIC_PAGES = ["/login", "/signup"];

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // the landing page is open to everyone, signed in or not
  if (pathname === "/") return NextResponse.next();
  const isPublic = PUBLIC_PAGES.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const user = await verifyAccessToken(req.cookies.get(ACCESS_COOKIE)?.value);

  if (isPublic) {
    if (user) return NextResponse.redirect(new URL("/dashboard", req.url));
    return NextResponse.next();
  }
  if (user) return NextResponse.next();

  // Access token missing/expired: try silent refresh (refresh cookie is scoped to /api/auth)
  const url = new URL("/api/auth/refresh", req.url);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt)$).*)"],
};
