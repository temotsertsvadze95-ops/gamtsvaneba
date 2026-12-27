import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { rotateSession } from "@/lib/auth";
import { ok, route, unauthorized } from "@/lib/api";

function safeNext(n: string | null) {
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard";
}

/** Used by proxy.ts for page navigations: rotate and redirect back, or go to /login */
export const GET = route(async (req) => {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  let okRotate = false;
  try {
    okRotate = await rotateSession();
  } catch (e) {
    unstable_rethrow(e);
  }
  if (okRotate) return NextResponse.redirect(new URL(next, req.url));
  const login = new URL("/login", req.url);
  if (next !== "/dashboard") login.searchParams.set("next", next);
  return NextResponse.redirect(login);
});

/** Used by the client fetch wrapper after a 401 */
export const POST = route(async () => {
  const rotated = await rotateSession();
  if (!rotated) throw unauthorized("სესია ამოიწურა");
  return ok({ ok: true });
});
