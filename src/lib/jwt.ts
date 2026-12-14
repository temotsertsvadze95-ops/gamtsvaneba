// JWT helpers (jose) — no DB access, safe to use from proxy.ts
import { createHash } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "./constants";

export const ACCESS_TTL_SEC = 15 * 60; // 15 minutes
export const REFRESH_TTL_SEC = 30 * 24 * 60 * 60; // 30 days

export type AccessPayload = { sub: string; role: Role; name: string; email: string; typ: "access" };
export type RefreshPayload = { sub: string; jti: string; typ: "refresh" };

let warnedDevSecret = false;
let warnedDerived = false;

export type JwtKeySource = "env" | "derived-from-mongodb" | "derived-from-redis" | "insecure-local" | "missing";

/**
 * When JWT_ACCESS_SECRET / JWT_REFRESH_SECRET aren't set, signing keys are derived from the
 * active database's credential (MongoDB connection string or Upstash token). Those are server-only
 * secrets too, so connecting a database is the only setup needed. Rotating the database password
 * then signs everyone out. Explicit secrets always win.
 * (Same store order as src/lib/db.ts — duplicated here because proxy.ts must not import db code.)
 */
function databaseSecret(): { source: "derived-from-mongodb" | "derived-from-redis"; value: string } | null {
  const ds = process.env.DATA_STORE?.toLowerCase();
  const mongo = process.env.MONGODB_URI;
  const redis = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (ds === "local") return null;
  if (mongo && ds !== "redis") return { source: "derived-from-mongodb", value: mongo };
  if (redis && ds !== "mongodb") return { source: "derived-from-redis", value: redis };
  return null;
}

/** Where the JWT signing keys come from (for /api/health) */
export function jwtKeySource(): JwtKeySource {
  const explicit = ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"].every((k) => (process.env[k]?.length ?? 0) >= 32);
  if (explicit) return "env";
  const derived = databaseSecret();
  if (derived) return derived.source;
  const ds = process.env.DATA_STORE?.toLowerCase();
  const hasRedis = !!(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL);
  if ((ds === "local" || (!ds && !process.env.MONGODB_URI && !hasRedis)) && !process.env.VERCEL) return "insecure-local";
  return "missing";
}

function secret(name: "JWT_ACCESS_SECRET" | "JWT_REFRESH_SECRET") {
  const s = process.env[name];
  if (s && s.length >= 32) return new TextEncoder().encode(s);
  const derived = !s ? databaseSecret() : null;
  if (derived) {
    if (!warnedDerived) {
      warnedDerived = true;
      console.warn(`[auth] JWT secrets not set — deriving signing keys from the database credential (${derived.source}).`);
    }
    // a separate key per token type
    return new Uint8Array(createHash("sha256").update(`gamtsvaneba:jwt:${name}:${derived.value}`).digest());
  }
  // Zero-config local testing: only with the local FILE store — never on Vercel, Redis or MongoDB
  const ds = process.env.DATA_STORE?.toLowerCase();
  const hasRedis = !!(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL);
  const localStore = ds === "local" || (!ds && !process.env.MONGODB_URI && !hasRedis);
  if (!s && localStore && !process.env.VERCEL) {
    if (!warnedDevSecret) {
      warnedDevSecret = true;
      console.warn(`[auth] ${name} not set — using an insecure built-in secret for local testing.`);
    }
    return new TextEncoder().encode(`insecure-local-testing-only-${name}-do-not-use-in-production`);
  }
  throw new Error(`${name} უნდა იყოს მინიმუმ 32 სიმბოლო`);
}

export async function signAccessToken(p: Omit<AccessPayload, "typ">) {
  return new SignJWT({ role: p.role, name: p.name, email: p.email, typ: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.sub)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SEC}s`)
    .sign(secret("JWT_ACCESS_SECRET"));
}

export async function signRefreshToken(sub: string, jti: string) {
  return new SignJWT({ typ: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TTL_SEC}s`)
    .sign(secret("JWT_REFRESH_SECRET"));
}

export async function verifyAccessToken(token: string | undefined): Promise<AccessPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret("JWT_ACCESS_SECRET"), { algorithms: ["HS256"] });
    if (payload.typ !== "access" || !payload.sub) return null;
    return {
      sub: payload.sub,
      role: payload.role as Role,
      name: String(payload.name ?? ""),
      email: String(payload.email ?? ""),
      typ: "access",
    };
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(token: string | undefined): Promise<RefreshPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret("JWT_REFRESH_SECRET"), { algorithms: ["HS256"] });
    if (payload.typ !== "refresh" || !payload.sub || !payload.jti) return null;
    return { sub: payload.sub, jti: payload.jti, typ: "refresh" };
  } catch {
    return null;
  }
}
