import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getDb } from "@/lib/db";
import { issueSession, type UserDoc } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { registerUser } from "@/lib/signup";
import { GOOGLE_STATE_COOKIE, googleClientId, googleRedirectUri, safeNext } from "@/lib/google";

const jwks = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/**
 * Google redirects here. Verifies state + the ID token, then signs in:
 * an account already linked to this Google id, else one with the same (Google-verified) email,
 * which gets linked; otherwise a new account is created with the normal sign-up role rules.
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const jar = await cookies();
  let saved: { state?: string; invite?: string; next?: string } = {};
  try {
    saved = JSON.parse(jar.get(GOOGLE_STATE_COOKIE)?.value ?? "{}");
  } catch {}
  jar.set(GOOGLE_STATE_COOKIE, "", { path: "/api/auth/google", maxAge: 0 });
  // failures go back to the page they started from, with the message shown as a toast
  const fail = (msg: string) =>
    NextResponse.redirect(new URL(`${saved.invite ? `/signup?invite=${encodeURIComponent(saved.invite)}&` : "/login?"}error=${encodeURIComponent(msg)}`, req.url));

  try {
    const code = sp.get("code");
    if (sp.get("error") || !code) return fail("Google-ით შესვლა გაუქმდა");
    if (!saved.state || saved.state !== sp.get("state")) return fail("სესია ვადაგასულია, სცადეთ თავიდან");

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: googleClientId()!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: googleRedirectUri(req),
        grant_type: "authorization_code",
      }),
    });
    const tokens = (await tokenRes.json()) as { id_token?: string };
    if (!tokenRes.ok || !tokens.id_token) return fail("Google-მა შესვლა არ დაადასტურა");
    const { payload } = await jwtVerify(tokens.id_token, jwks, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: googleClientId(),
    });
    const sub = payload.sub;
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    if (!sub || !email || payload.email_verified !== true) return fail("Google ანგარიშის ელ-ფოსტა დაუდასტურებელია");

    const db = await getDb();
    const users = db.collection<UserDoc>("users");
    let user = (await users.findOne({ "providers.google.sub": sub })) ?? (await users.findOne({ email }));
    if (user && user.providers?.google?.sub !== sub) {
      await users.updateOne({ _id: user._id }, { $set: { "providers.google": { sub }, updatedAt: new Date() } });
    }
    if (!user) {
      const name = (typeof payload.name === "string" && payload.name.trim()) || email.split("@")[0];
      user = await registerUser(db, { name: name.slice(0, 100), email, providers: { google: { sub } } }, saved.invite);
    }
    if (!user.active) return fail("ანგარიში დეაქტივირებულია");
    await issueSession(user);
    return NextResponse.redirect(new URL(safeNext(saved.next), req.url));
  } catch (e) {
    if (e instanceof ApiError) return fail(e.message);
    console.error(e);
    return fail("Google-ით შესვლა ვერ მოხერხდა");
  }
}
