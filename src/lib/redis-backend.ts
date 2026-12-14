/**
 * Upstash Redis backend for the embedded store — persistent, serverless-friendly (HTTP),
 * and available as a one-click Vercel Marketplace integration. Intended for TEMPORARY testing
 * on Vercel until MongoDB Atlas is connected.
 *
 * Layout (prefix defaults to "gm:"):
 *   gm:c:<collection>   HASH  docKey → document as Extended JSON
 *   gm:v:<collection>   STRING version counter, bumped on every committed write
 *   gm:photo:<id>       STRING base64 photo bytes
 *
 * Writes are compare-and-set via a Lua script, so concurrent serverless instances can't
 * overwrite each other. Reads are cached per instance and revalidated with one GET per access.
 */
import { Redis } from "@upstash/redis";
import { parseDoc, serializeDoc, docKey, type Change, type Doc, type Snapshot, type StoreBackend } from "./local-store";

export function redisConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

const prefix = () => process.env.REDIS_PREFIX || "gm:";

let client: Redis | null = null;
export function getRedis(): Redis {
  if (!client) {
    const cfg = redisConfig();
    if (!cfg) throw new Error("Upstash Redis is not configured (KV_REST_API_URL / KV_REST_API_TOKEN)");
    client = new Redis({ url: cfg.url, token: cfg.token, automaticDeserialization: false });
  }
  return client;
}

// KEYS[1]=version key, KEYS[2]=hash key; ARGV[1]=expected version, then ops: "S",field,value | "D",field
const CAS_SCRIPT = `
local cur = redis.call('GET', KEYS[1])
if not cur then cur = '0' end
if cur ~= ARGV[1] then return 0 end
local i = 2
while i <= #ARGV do
  if ARGV[i] == 'S' then
    redis.call('HSET', KEYS[2], ARGV[i + 1], ARGV[i + 2])
    i = i + 3
  else
    redis.call('HDEL', KEYS[2], ARGV[i + 1])
    i = i + 2
  end
end
return redis.call('INCR', KEYS[1])
`;

function pairs(raw: unknown): [string, string][] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    const out: [string, string][] = [];
    for (let i = 0; i < raw.length; i += 2) out.push([String(raw[i]), String(raw[i + 1])]);
    return out;
  }
  return Object.entries(raw as Record<string, unknown>).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]);
}

export class RedisBackend implements StoreBackend {
  readonly kind = "redis" as const;
  private cache = new Map<string, Snapshot>();

  private keys(c: string) {
    return { ver: `${prefix()}v:${c}`, hash: `${prefix()}c:${c}` };
  }

  async load(c: string): Promise<Snapshot> {
    const redis = getRedis();
    const { ver, hash } = this.keys(c);
    const version = String((await redis.get<string>(ver)) ?? "0");
    const hit = this.cache.get(c);
    if (hit && hit.version === version) return hit;
    const [v2, raw] = (await redis.multi().get(ver).hgetall(hash).exec()) as [unknown, unknown]; // atomic snapshot
    const docs = pairs(raw)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)) // ObjectId keys sort by creation time
      .map(([, v]) => parseDoc(v));
    const snap = { docs, version: String(v2 ?? "0") };
    this.cache.set(c, snap);
    return snap;
  }

  async commit(c: string, expected: string, change: Change): Promise<boolean> {
    const { ver, hash } = this.keys(c);
    const args: string[] = [expected];
    for (const d of change.put) args.push("S", docKey(d), serializeDoc(d));
    for (const k of change.del) args.push("D", k);
    const res = Number(await getRedis().eval(CAS_SCRIPT, [ver, hash], args));
    if (!res) return false;
    // update the local cache to the committed state
    const prev = this.cache.get(c);
    if (prev && prev.version === expected) {
      const puts = new Map(change.put.map((d) => [docKey(d), d]));
      const dels = new Set(change.del);
      const existing = new Set(prev.docs.map(docKey));
      const docs: Doc[] = [
        ...prev.docs.flatMap((d) => (dels.has(docKey(d)) ? [] : [puts.get(docKey(d)) ?? d])),
        ...change.put.filter((d) => !existing.has(docKey(d))),
      ];
      this.cache.set(c, { docs, version: String(res) });
    } else {
      this.cache.delete(c);
    }
    return true;
  }

  async drop(c: string) {
    const { ver, hash } = this.keys(c);
    await getRedis().pipeline().del(hash).incr(ver).exec();
    this.cache.delete(c);
  }

  // ── photos ──
  async putPhoto(id: string, bytes: Buffer) {
    await getRedis().set(`${prefix()}photo:${id}`, bytes.toString("base64"));
  }
  /** Many photos in few requests (Upstash caps a request at 10 MB, so batches stay ≤ ~3 MB) */
  async putPhotos(items: { id: string; bytes: Buffer }[]) {
    let batch = getRedis().pipeline();
    let size = 0;
    let n = 0;
    for (const it of items) {
      const b64 = it.bytes.toString("base64");
      if (size + b64.length > 3_000_000 && n) {
        await batch.exec();
        batch = getRedis().pipeline();
        size = 0;
        n = 0;
      }
      batch.set(`${prefix()}photo:${it.id}`, b64);
      size += b64.length;
      n++;
    }
    if (n) await batch.exec();
  }
  async getPhoto(id: string): Promise<Buffer | null> {
    const v = await getRedis().get<string>(`${prefix()}photo:${id}`);
    return v ? Buffer.from(v, "base64") : null;
  }
  async clearPhotos() {
    const redis = getRedis();
    let cursor: string | number = 0;
    do {
      const [next, keys] = (await redis.scan(cursor, { match: `${prefix()}photo:*`, count: 200 })) as [string | number, string[]];
      if (keys.length) await redis.del(...keys);
      cursor = next;
    } while (String(cursor) !== "0");
  }

  /** Cheap connectivity check for /api/health */
  async ping() {
    return (await getRedis().ping()) === "PONG";
  }
}
