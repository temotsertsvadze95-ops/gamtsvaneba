import "server-only";
import { ApiError } from "./api";

type Entry = { count: number; windowStart: number; blockedUntil: number };

// shortcut: in-memory, so each server instance counts on its own and a restart clears it;
// move to Redis (Upstash is already wired up in db.ts) if one shared limit across instances is needed.
const hits = new Map<string, Entry>();

const LIMIT = 5;
const WINDOW_MS = 60_000;
const BLOCK_MS = 15 * 60_000;

/** Client IP as Vercel reports it (it sets x-real-ip / x-forwarded-for itself); "local" in dev without a proxy. */
export function clientIp(req: Request) {
  return req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}

/**
 * More than LIMIT requests within WINDOW_MS from one key blocks that key for BLOCK_MS.
 * Returns the seconds left in the block, or 0 when the request may go ahead.
 */
export function hit(key: string, now = Date.now()): number {
  let e = hits.get(key);
  if (e && e.blockedUntil > now) return Math.ceil((e.blockedUntil - now) / 1000);
  if (!e || now - e.windowStart >= WINDOW_MS) {
    e = { count: 0, windowStart: now, blockedUntil: 0 };
    hits.set(key, e);
  }
  e.count++;
  if (e.count > LIMIT) {
    e.blockedUntil = now + BLOCK_MS;
    return Math.ceil(BLOCK_MS / 1000);
  }
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.blockedUntil <= now && now - v.windowStart >= WINDOW_MS) hits.delete(k);
  return 0;
}

/** Throws 429 when this client has gone over the limit on this route. */
export function rateLimit(req: Request, route: string) {
  const wait = hit(`${route}:${clientIp(req)}`);
  if (wait) throw new ApiError(429, `ძალიან ბევრი მცდელობა. სცადეთ ${Math.ceil(wait / 60)} წუთში`);
}
