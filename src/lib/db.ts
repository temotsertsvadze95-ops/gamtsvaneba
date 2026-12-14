import "server-only";
import { MongoClient, Db, ObjectId } from "mongodb";
import { EmbeddedStore, FileBackend, localDataDir } from "./local-store";
import { RedisBackend, redisConfig } from "./redis-backend";

/**
 * Data store selection (first match wins)
 *  - DATA_STORE=mongodb|redis|local  → forced
 *  - MONGODB_URI set                 → MongoDB / Atlas (production target)
 *  - KV_REST_API_URL + _TOKEN set    → Upstash Redis (temporary testing on Vercel)
 *  - otherwise                       → local files in .data/ (development only)
 * Everything else in the app talks to `getDb()` and never knows which one is active.
 */
export type StoreKind = "mongodb" | "redis" | "local";

export function storeKind(): StoreKind {
  const s = process.env.DATA_STORE?.toLowerCase();
  if (s === "local" || s === "mongodb" || s === "redis") return s;
  if (process.env.MONGODB_URI) return "mongodb";
  if (redisConfig()) return "redis";
  return "local";
}

const dbName = () => process.env.MONGODB_DB || "gamtsvaneba";

type Cached = {
  client: MongoClient | null;
  promise: Promise<MongoClient> | null;
  indexes: Promise<void> | null;
  embedded: EmbeddedStore | null;
};

// Reuse across hot reloads and serverless invocations (Vercel)
const g = globalThis as unknown as { _mongo?: Cached };
const cached: Cached = g._mongo ?? { client: null, promise: null, indexes: null, embedded: null };
g._mongo = cached;

async function getClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI გარემოს ცვლადი არ არის მითითებული");
  if (cached.client) return cached.client;
  if (!cached.promise) {
    cached.promise = new MongoClient(uri, { maxPoolSize: 10 }).connect().catch((e) => {
      cached.promise = null;
      throw e;
    });
  }
  cached.client = await cached.promise;
  return cached.client;
}

/** The embedded (non-Mongo) store: Upstash Redis on Vercel, or files in .data/ locally */
export function getEmbeddedStore(): EmbeddedStore {
  if (!cached.embedded) {
    const kind = storeKind();
    if (kind === "redis") {
      cached.embedded = new EmbeddedStore(new RedisBackend());
      console.warn("[db] Using Upstash Redis store (temporary testing). Set MONGODB_URI to use MongoDB Atlas.");
    } else {
      if (process.env.VERCEL) {
        // Vercel's filesystem is ephemeral — never silently lose data there
        throw new Error("Vercel-ზე საჭიროა მონაცემთა ბაზა: დააკავშირეთ Upstash Redis ან მიუთითეთ MONGODB_URI");
      }
      const backend = new FileBackend(localDataDir());
      cached.embedded = new EmbeddedStore(backend);
      console.warn(`[db] Using LOCAL file store at ${backend.rootDir} (testing only). Set MONGODB_URI to use MongoDB Atlas.`);
    }
  }
  return cached.embedded;
}

export async function getDb(): Promise<Db> {
  const db: Db =
    storeKind() !== "mongodb"
      ? (getEmbeddedStore().asDb() as unknown as Db)
      : (await getClient()).db(dbName());
  if (!cached.indexes) {
    cached.indexes = ensureIndexes(db).catch((e) => {
      cached.indexes = null;
      console.error("Index creation failed", e);
    });
  }
  await cached.indexes;
  return db;
}

/** For scripts: close the MongoDB connection (no-op for the local store) */
export async function closeDb() {
  if (cached.client) await cached.client.close();
  cached.client = null;
  cached.promise = null;
  cached.indexes = null;
}

async function ensureIndexes(db: Db) {
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("sessions").createIndex({ userId: 1 }),
    db.collection("invites").createIndex({ token: 1 }, { unique: true }),
    db.collection("areas").createIndex({ code: 1 }, { unique: true }),
    db.collection("areas").createIndex({ managerIds: 1 }),
    db.collection("plants").createIndex({ tagId: 1 }, { unique: true }),
    db.collection("plants").createIndex({ areaId: 1, health: 1 }),
    db.collection("species").createIndex({ name: 1 }, { unique: true }),
    db.collection("tasks").createIndex({ assigneeId: 1, status: 1, dueDate: 1 }),
    db.collection("tasks").createIndex({ areaId: 1, status: 1 }),
    db.collection("tasks").createIndex({ plantId: 1, status: 1 }),
    db.collection("schedules").createIndex({ areaId: 1 }),
    db.collection("healthLogs").createIndex({ plantId: 1, createdAt: -1 }),
    db.collection("issues").createIndex({ status: 1, createdAt: -1 }),
    db.collection("notifications").createIndex({ userId: 1, read: 1, createdAt: -1 }),
  ]);
}

export function oid(id: string | ObjectId | null | undefined): ObjectId | null {
  if (!id) return null;
  if (id instanceof ObjectId) return id;
  return ObjectId.isValid(id) && /^[a-f\d]{24}$/i.test(id) ? new ObjectId(id) : null;
}

/** Atomic, human-readable sequential codes: A-001, T-00001 */
export async function nextCode(kind: "area" | "plant"): Promise<string> {
  const db = await getDb();
  const res = await db
    .collection<{ _id: string; seq: number }>("counters")
    .findOneAndUpdate({ _id: kind }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
  const seq = res?.seq ?? 1;
  return kind === "area" ? `A-${String(seq).padStart(3, "0")}` : `T-${String(seq).padStart(5, "0")}`;
}

export { ObjectId };
