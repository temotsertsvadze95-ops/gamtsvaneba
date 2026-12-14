import "server-only";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { ObjectId } from "mongodb";
import { getDb, oid } from "./db";
import { ACCESS_COOKIE, REFRESH_COOKIE, type Role } from "./constants";
import {
  ACCESS_TTL_SEC, REFRESH_TTL_SEC, signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken,
} from "./jwt";
import { forbidden, unauthorized } from "./api";

export interface UserDoc {
  _id: ObjectId;
  name: string;
  email: string;
  passwordHash?: string;
  role: Role;
  phone?: string;
  managerId?: ObjectId | null;
  active: boolean;
  // reserved for future OAuth (Google) sign-in
  providers?: { google?: { sub: string } };
  createdAt: Date;
  updatedAt?: Date;
}

export type CurrentUser = { id: ObjectId; idStr: string; role: Role; name: string; email: string };

const secure = process.env.NODE_ENV === "production";

/** Issue a new access + refresh token pair and set both as httpOnly cookies. Reusable for future Google sign-in. */
export async function issueSession(user: Pick<UserDoc, "_id" | "role" | "name" | "email">) {
  const db = await getDb();
  const jti = randomUUID();
  const expiresAt = new Date(Date.now() + REFRESH_TTL_SEC * 1000);
  await db.collection("sessions").insertOne({ _id: jti as unknown as ObjectId, userId: user._id, expiresAt, createdAt: new Date() });
  const [access, refresh] = await Promise.all([
    signAccessToken({ sub: user._id.toString(), role: user.role, name: user.name, email: user.email }),
    signRefreshToken(user._id.toString(), jti),
  ]);
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, access, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: ACCESS_TTL_SEC });
  jar.set(REFRESH_COOKIE, refresh, { httpOnly: true, secure, sameSite: "lax", path: "/api/auth", maxAge: REFRESH_TTL_SEC });
}

/** Rotate refresh token: validates the stored session, deletes it, issues a fresh pair. */
export async function rotateSession(): Promise<boolean> {
  const jar = await cookies();
  const payload = await verifyRefreshToken(jar.get(REFRESH_COOKIE)?.value);
  if (!payload) return false;
  const db = await getDb();
  const sessions = db.collection<{ _id: string; userId: ObjectId; expiresAt: Date }>("sessions");
  const session = await sessions.findOneAndDelete({ _id: payload.jti });
  if (!session || session.userId.toString() !== payload.sub || session.expiresAt < new Date()) {
    // Possible token reuse: revoke all sessions for this user
    const uid = oid(payload.sub);
    if (uid && !session) await sessions.deleteMany({ userId: uid });
    return false;
  }
  const user = await db.collection<UserDoc>("users").findOne({ _id: session.userId });
  if (!user || !user.active) return false;
  await issueSession(user);
  return true;
}

export async function clearSession() {
  const jar = await cookies();
  const payload = await verifyRefreshToken(jar.get(REFRESH_COOKIE)?.value);
  if (payload) {
    const db = await getDb();
    await db.collection<{ _id: string }>("sessions").deleteOne({ _id: payload.jti });
  }
  jar.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  jar.set(REFRESH_COOKIE, "", { path: "/api/auth", maxAge: 0 });
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const jar = await cookies();
  const p = await verifyAccessToken(jar.get(ACCESS_COOKIE)?.value);
  if (!p) return null;
  return { id: new ObjectId(p.sub), idStr: p.sub, role: p.role, name: p.name, email: p.email };
}

export async function requireUser(...roles: Role[]): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) throw unauthorized();
  if (roles.length && !roles.includes(u.role)) throw forbidden();
  return u;
}

export function publicUser(u: UserDoc) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, providers, ...rest } = u;
  return rest;
}
