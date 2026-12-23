import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hit, clientIp } from "@/lib/rate-limit";
import { GOOGLE_STATE_COOKIE, googleClientId, googleEnabled, googleRedirectUri, safeNext } from "@/lib/google";

/** Starts Google sign-in/sign-up: remembers state (+ invite, next) in a short cookie and redirects to Google. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  if (!googleEnabled()) return NextResponse.redirect(new URL("/login?error=" + encodeURIComponent("Google-ით შესვლა არ არის ჩართული"), req.url));
  const wait = hit(`google:${clientIp(req)}`);
  if (wait) return NextResponse.redirect(new URL("/login?error=" + encodeURIComponent(`ძალიან ბევრი მცდელობა. სცადეთ ${Math.ceil(wait / 60)} წუთში`), req.url));
  const state = randomUUID();
  const jar = await cookies();
  jar.set(GOOGLE_STATE_COOKIE, JSON.stringify({ state, invite: sp.get("invite") ?? undefined, next: safeNext(sp.get("next")) }), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/auth/google", maxAge: 600,
  });
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: googleClientId()!,
    redirect_uri: googleRedirectUri(req),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();
  return NextResponse.redirect(url);
}
