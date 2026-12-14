import "server-only";
import { MongoClient, Db, GridFSBucket, ObjectId } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "gamtsvaneba";

type Cached = { client: MongoClient | null; promise: Promise<MongoClient> | null; indexes: Promise<void> | null };

// Reuse the client across hot reloads and serverless invocations (Vercel)
const g = globalThis as unknown as { _mongo?: Cached };
const cached: Cached = g._mongo ?? { client: null, promise: null, indexes: null };
g._mongo = cached;

async function getClient(): Promise<MongoClient> {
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

export async function getDb(): Promise<Db> {
  const client = await getClient();
  const db = client.db(dbName);
  if (!cached.indexes) {
    cached.indexes = ensureIndexes(db).catch((e) => {
      cached.indexes = null;
      console.error("Index creation failed", e);
    });
  }
  await cached.indexes;
  return db;
}

export async function getPhotoBucket(): Promise<GridFSBucket> {
  const db = await getDb();
  return new GridFSBucket(db, { bucketName: "photos" });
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
