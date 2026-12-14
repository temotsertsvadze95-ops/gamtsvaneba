/**
 * Embedded document store — a stand-in for MongoDB while testing.
 *
 * Implements the subset of the MongoDB driver's `Db` / `Collection` API this app uses, with real
 * MongoDB query / update / aggregation semantics (via `mingo`). Documents are persisted by a
 * pluggable backend:
 *
 *   • FileBackend  — Extended JSON files in `.data/db/` (local development, zero setup)
 *   • RedisBackend — Upstash Redis over HTTPS (works on Vercel serverless; see redis-backend.ts)
 *
 * Every write is an optimistic compare-and-set against a per-collection version, so concurrent
 * requests (or several serverless instances) can never overwrite each other's changes.
 *
 * Switch to MongoDB Atlas by setting MONGODB_URI (see src/lib/db.ts) — no other code changes.
 */
import fs from "fs";
import path from "path";
import { find as mingoFind, aggregate as mingoAggregate, update as mingoUpdate } from "mingo";
import { BSON, ObjectId } from "mongodb";

export type Doc = Record<string, unknown>;
type Filter = Record<string, unknown>;
type Update = Record<string, unknown>;

// ObjectIds are held internally as tagged strings so mingo compares/sorts/groups them by value.
const OID = "\u0001oid:";

/** Deep-copies while converting ObjectIds to tagged strings (Dates are copied too) */
export function encode(v: unknown): unknown {
  if (v instanceof Date) return new Date(v.getTime());
  if (v instanceof ObjectId) return OID + v.toHexString();
  if (v === null || typeof v !== "object" || v instanceof RegExp) return v;
  if (Array.isArray(v)) return v.map(encode);
  const out: Doc = {};
  for (const [k, val] of Object.entries(v)) if (val !== undefined) out[k] = encode(val);
  return out;
}

/** Deep-copies while converting tagged strings back to ObjectIds */
export function decode(v: unknown): unknown {
  if (typeof v === "string" && v.startsWith(OID)) return new ObjectId(v.slice(OID.length));
  if (v instanceof Date) return new Date(v.getTime());
  if (v === null || typeof v !== "object" || v instanceof RegExp) return v;
  if (Array.isArray(v)) return v.map(decode);
  const out: Doc = {};
  for (const [k, val] of Object.entries(v)) out[k] = decode(val);
  return out;
}

/** Internal (encoded) doc ⇄ Extended JSON text, used by backends for storage */
export const serializeDoc = (d: Doc) => BSON.EJSON.stringify(decode(d) as Doc, { relaxed: true });
export const parseDoc = (s: string) => encode(BSON.EJSON.parse(s, { relaxed: true })) as Doc;

/** Stable storage key for a document's _id */
export const docKey = (d: Doc) => (typeof d._id === "string" ? d._id : JSON.stringify(d._id));

const copy = <T>(v: T): T => structuredClone(v);

// ── Backend contract ────────────────────────────────────────────────────

export interface Snapshot {
  docs: readonly Doc[]; // encoded, treat as immutable
  version: string;
}
export interface Change {
  put: Doc[]; // encoded docs to insert / replace (by _id)
  del: string[]; // docKeys to delete
}
export interface StoreBackend {
  readonly kind: "file" | "redis";
  load(collection: string): Promise<Snapshot>;
  /** Apply atomically iff the collection is still at `expectedVersion`; false = conflict, retry */
  commit(collection: string, expectedVersion: string, change: Change): Promise<boolean>;
  drop(collection: string): Promise<void>;
}

// ── File backend (local development) ────────────────────────────────────

export class FileBackend implements StoreBackend {
  readonly kind = "file" as const;
  private cache = new Map<string, Snapshot>();
  constructor(readonly rootDir: string) {}

  get dbDir() {
    return path.join(/*turbopackIgnore: true*/ this.rootDir, "db");
  }
  private file(c: string) {
    return path.join(/*turbopackIgnore: true*/ this.dbDir, `${encodeURIComponent(c)}.json`);
  }
  private mtime(c: string) {
    try {
      return String(fs.statSync(/*turbopackIgnore: true*/ this.file(c)).mtimeMs);
    } catch {
      return "0";
    }
  }

  async load(c: string): Promise<Snapshot> {
    const version = this.mtime(c); // reloads if another process (e.g. the seed script) wrote the file
    const hit = this.cache.get(c);
    if (hit && hit.version === version) return hit;
    const raw = version === "0" ? [] : (BSON.EJSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ this.file(c), "utf8"), { relaxed: true }) as Doc[]);
    const snap = { docs: raw.map((d) => encode(d) as Doc), version };
    this.cache.set(c, snap);
    return snap;
  }

  async commit(c: string, expected: string, change: Change) {
    if (this.mtime(c) !== expected) return false;
    const cur = (await this.load(c)).docs;
    const puts = new Map(change.put.map((d) => [docKey(d), d]));
    const dels = new Set(change.del);
    const existing = new Set(cur.map(docKey));
    // replaced docs keep their position (natural/insertion order); new docs are appended
    const next = [
      ...cur.flatMap((d) => (dels.has(docKey(d)) ? [] : [puts.get(docKey(d)) ?? d])),
      ...change.put.filter((d) => !existing.has(docKey(d))),
    ];
    fs.mkdirSync(/*turbopackIgnore: true*/ this.dbDir, { recursive: true });
    const tmp = `${this.file(c)}.${process.pid}.tmp`;
    fs.writeFileSync(/*turbopackIgnore: true*/ tmp, BSON.EJSON.stringify(next.map((d) => decode(d)) as Doc[], undefined, 1, { relaxed: true }));
    fs.renameSync(/*turbopackIgnore: true*/ tmp, this.file(c));
    this.cache.set(c, { docs: next, version: this.mtime(c) });
    return true;
  }

  async drop(c: string) {
    try {
      fs.unlinkSync(/*turbopackIgnore: true*/ this.file(c));
    } catch {
      /* already gone */
    }
    this.cache.delete(c);
  }
}

// ── Collection (MongoDB driver–compatible subset) ───────────────────────

function duplicateKeyError(coll: string, field: string, value: unknown) {
  return Object.assign(new Error(`E11000 duplicate key error collection: ${coll} index: ${field}_1 dup key: ${String(value)}`), { code: 11000 });
}

/** Equality fields of a filter, used as the base document for upserts */
function upsertBase(filter: Filter): Doc {
  const base: Doc = {};
  for (const [k, v] of Object.entries(filter)) {
    if (k.startsWith("$")) continue;
    if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && Object.keys(v).some((x) => x.startsWith("$"))) continue;
    base[k] = v;
  }
  return base;
}

function applyUpdate(doc: Doc, update: Update) {
  const ops = Object.keys(update);
  if (ops.length && ops.every((k) => !k.startsWith("$"))) {
    const id = doc._id; // replacement document
    for (const k of Object.keys(doc)) delete doc[k];
    Object.assign(doc, update, { _id: id });
    return;
  }
  const { $setOnInsert: _ignored, ...rest } = update; // eslint-disable-line @typescript-eslint/no-unused-vars
  mingoUpdate(doc, rest as never, undefined, undefined, { cloneMode: "deep" });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class StoreCursor<T = Doc> {
  private _sort?: Record<string, 1 | -1>;
  private _limit = 0;
  private _skip = 0;
  constructor(private source: () => Promise<readonly Doc[]>, private filter: Filter, private projection?: Record<string, 0 | 1>) {}
  sort(s: Record<string, 1 | -1>) {
    this._sort = s;
    return this;
  }
  limit(n: number) {
    this._limit = n;
    return this;
  }
  skip(n: number) {
    this._skip = n;
    return this;
  }
  project(p: Record<string, 0 | 1>) {
    this.projection = p;
    return this;
  }
  async toArray(): Promise<T[]> {
    const docs = await this.source();
    let c = mingoFind(docs as Doc[], encode(this.filter) as Filter, this.projection && Object.keys(this.projection).length ? this.projection : undefined);
    if (this._sort) c = c.sort(this._sort);
    if (this._skip) c = c.skip(this._skip);
    if (this._limit) c = c.limit(this._limit);
    return (c.all() as Doc[]).map((d) => decode(d) as T);
  }
}

type MutationResult<R> = { put: Doc[]; del: Doc[]; result: R };

class StoreCollection<T = Doc> {
  constructor(private store: EmbeddedStore, readonly collectionName: string) {}

  private get backend() {
    return this.store.backend;
  }
  private get unique() {
    return this.store.uniqueFields(this.collectionName);
  }
  private async docs() {
    return (await this.backend.load(this.collectionName)).docs;
  }
  private matchIn(docs: readonly Doc[], filter: Filter = {}): Doc[] {
    return mingoFind(docs as Doc[], encode(filter) as Filter).all() as Doc[];
  }

  /** Read-compute-commit loop with optimistic concurrency (retries on conflicting writes). */
  private async mutate<R>(fn: (docs: readonly Doc[]) => MutationResult<R>): Promise<R> {
    for (let attempt = 0; attempt < 10; attempt++) {
      const snap = await this.backend.load(this.collectionName);
      const out = fn(snap.docs);
      if (!out.put.length && !out.del.length) return out.result;
      const ok = await this.backend.commit(this.collectionName, snap.version, { put: out.put, del: out.del.map(docKey) });
      if (ok) return out.result;
      await sleep(10 + Math.random() * 40 * (attempt + 1));
    }
    throw new Error(`write conflict on ${this.collectionName}, please retry`);
  }

  /** Unique-index check of `puts` against the stored docs (excluding replaced/deleted ones) and each other */
  private checkUnique(docs: readonly Doc[], puts: Doc[], removed: Set<string> = new Set()) {
    const replaced = new Set([...removed, ...puts.map(docKey)]);
    for (const field of this.unique) {
      const seen = new Set<unknown>();
      for (const d of docs) if (!replaced.has(docKey(d)) && d[field] !== undefined) seen.add(d[field]);
      for (const p of puts) {
        const v = p[field];
        if (v === undefined) continue;
        if (seen.has(v)) throw duplicateKeyError(this.collectionName, field, v);
        seen.add(v);
      }
    }
  }

  // ── reads ──
  find(filter: Filter = {}, options: { projection?: Record<string, 0 | 1> } = {}) {
    return new StoreCursor<T>(() => this.docs(), filter, options.projection);
  }

  async findOne(filter: Filter = {}, options: { projection?: Record<string, 0 | 1>; sort?: Record<string, 1 | -1> } = {}): Promise<T | null> {
    const c = this.find(filter, options).limit(1);
    if (options.sort) c.sort(options.sort);
    return (await c.toArray())[0] ?? null;
  }

  async countDocuments(filter: Filter = {}, options: { limit?: number } = {}) {
    const n = this.matchIn(await this.docs(), filter).length;
    return options.limit ? Math.min(n, options.limit) : n;
  }

  async estimatedDocumentCount() {
    return (await this.docs()).length;
  }

  aggregate<R = Doc>(pipeline: Doc[]) {
    return {
      toArray: async (): Promise<R[]> => (mingoAggregate((await this.docs()) as Doc[], encode(pipeline) as Doc[]) as Doc[]).map((d) => decode(d) as R),
    };
  }

  // ── writes ──
  async insertOne(doc: Doc) {
    if (doc._id === undefined) doc._id = new ObjectId(); // the driver mutates the input the same way
    const enc = encode(doc) as Doc;
    await this.mutate((docs) => {
      if (docs.some((d) => docKey(d) === docKey(enc))) throw duplicateKeyError(this.collectionName, "_id", enc._id);
      this.checkUnique(docs, [enc]);
      return { put: [enc], del: [], result: null };
    });
    return { acknowledged: true, insertedId: doc._id };
  }

  async insertMany(input: Doc[]) {
    const ids: Record<number, unknown> = {};
    input.forEach((doc, i) => {
      if (doc._id === undefined) doc._id = new ObjectId();
      ids[i] = doc._id;
    });
    const encs = input.map((d) => encode(d) as Doc);
    await this.mutate((docs) => {
      const keys = new Set(docs.map(docKey));
      for (const e of encs) {
        if (keys.has(docKey(e))) throw duplicateKeyError(this.collectionName, "_id", e._id);
        keys.add(docKey(e));
      }
      this.checkUnique(docs, encs);
      return { put: encs, del: [], result: null };
    });
    return { acknowledged: true, insertedCount: encs.length, insertedIds: ids };
  }

  private planUpdate(docs: readonly Doc[], filter: Filter, update: Update, many: boolean, upsert = false) {
    const targets = this.matchIn(docs, filter);
    const list = many ? targets : targets.slice(0, 1);
    const encUpdate = encode(update) as Update;
    const put: Doc[] = list.map((d) => {
      const next = copy(d);
      applyUpdate(next, encUpdate);
      next._id = d._id;
      return next;
    });
    let upserted: Doc | null = null;
    if (!list.length && upsert) {
      upserted = encode(upsertBase(filter)) as Doc;
      applyUpdate(upserted, encUpdate);
      if (upserted._id === undefined) upserted._id = encode(new ObjectId());
      put.push(upserted);
    }
    this.checkUnique(docs, put);
    return { before: list, after: put, upserted };
  }

  async updateOne(filter: Filter, update: Update, options: { upsert?: boolean } = {}) {
    const r = await this.mutate((docs) => {
      const p = this.planUpdate(docs, filter, update, false, options.upsert);
      return { put: p.after, del: [], result: p };
    });
    return { acknowledged: true, matchedCount: r.before.length, modifiedCount: r.before.length, upsertedCount: r.upserted ? 1 : 0, upsertedId: r.upserted ? decode(r.upserted._id) : null };
  }

  async updateMany(filter: Filter, update: Update, options: { upsert?: boolean } = {}) {
    const r = await this.mutate((docs) => {
      const p = this.planUpdate(docs, filter, update, true, options.upsert);
      return { put: p.after, del: [], result: p };
    });
    return { acknowledged: true, matchedCount: r.before.length, modifiedCount: r.before.length, upsertedCount: r.upserted ? 1 : 0, upsertedId: r.upserted ? decode(r.upserted._id) : null };
  }

  async findOneAndUpdate(filter: Filter, update: Update, options: { returnDocument?: "before" | "after"; upsert?: boolean } = {}): Promise<T | null> {
    const r = await this.mutate((docs) => {
      const p = this.planUpdate(docs, filter, update, false, options.upsert);
      return { put: p.after, del: [], result: p };
    });
    const out = options.returnDocument === "after" ? r.after[0] : r.before[0];
    return out ? (decode(out) as T) : null;
  }

  async findOneAndDelete(filter: Filter): Promise<T | null> {
    const d = await this.mutate((docs) => {
      const hit = this.matchIn(docs, filter)[0];
      return { put: [], del: hit ? [hit] : [], result: hit ?? null };
    });
    return d ? (decode(d) as T) : null;
  }

  async deleteOne(filter: Filter) {
    const n = await this.mutate((docs) => {
      const hit = this.matchIn(docs, filter)[0];
      return { put: [], del: hit ? [hit] : [], result: hit ? 1 : 0 };
    });
    return { acknowledged: true, deletedCount: n };
  }

  async deleteMany(filter: Filter = {}) {
    const n = await this.mutate((docs) => {
      const hits = this.matchIn(docs, filter);
      return { put: [], del: hits, result: hits.length };
    });
    return { acknowledged: true, deletedCount: n };
  }

  /** Applied as one atomic batch (all updates or none) */
  async bulkWrite(ops: Doc[]) {
    const modified = await this.mutate((docs) => {
      let working = [...docs];
      const put = new Map<string, Doc>();
      const del = new Map<string, Doc>();
      let count = 0;
      const replace = (next: Doc[]) => {
        for (const d of next) {
          put.set(docKey(d), d);
          del.delete(docKey(d));
          const i = working.findIndex((x) => docKey(x) === docKey(d));
          if (i >= 0) working[i] = d;
          else working.push(d);
        }
      };
      for (const op of ops) {
        const [name, spec] = Object.entries(op)[0] as [string, Doc];
        if (name === "updateOne" || name === "updateMany") {
          const p = this.planUpdate(working, spec.filter as Filter, spec.update as Update, name === "updateMany", spec.upsert as boolean);
          count += p.before.length;
          replace(p.after);
        } else if (name === "insertOne") {
          const d = spec.document as Doc;
          if (d._id === undefined) d._id = new ObjectId();
          replace([encode(d) as Doc]);
        } else if (name === "deleteOne" || name === "deleteMany") {
          const hits = this.matchIn(working, spec.filter as Filter);
          for (const h of name === "deleteOne" ? hits.slice(0, 1) : hits) {
            del.set(docKey(h), h);
            put.delete(docKey(h));
            working = working.filter((x) => docKey(x) !== docKey(h));
          }
        } else {
          throw new Error(`embedded store: unsupported bulkWrite op ${name}`);
        }
      }
      return { put: [...put.values()], del: [...del.values()], result: count };
    });
    return { acknowledged: true, modifiedCount: modified };
  }

  // ── admin ──
  async createIndex(spec: Record<string, unknown>, options: { unique?: boolean } = {}) {
    const fields = Object.keys(spec);
    if (options.unique && fields.length === 1) this.store.addUnique(this.collectionName, fields[0]);
    return fields.map((f) => `${f}_1`).join("_");
  }

  async drop() {
    await this.backend.drop(this.collectionName);
    return true;
  }
}

export class EmbeddedStore {
  private collections = new Map<string, StoreCollection>();
  private unique = new Map<string, Set<string>>();
  constructor(readonly backend: StoreBackend) {}

  uniqueFields(c: string) {
    return this.unique.get(c) ?? new Set<string>();
  }
  addUnique(c: string, field: string) {
    if (!this.unique.has(c)) this.unique.set(c, new Set());
    this.unique.get(c)!.add(field);
  }

  collection<T = Doc>(name: string): StoreCollection<T> {
    let c = this.collections.get(name);
    if (!c) {
      c = new StoreCollection(this, name);
      this.collections.set(name, c);
    }
    return c as unknown as StoreCollection<T>;
  }

  /** Minimal Db-like facade (`db.collection(name)`) */
  asDb() {
    return { databaseName: this.backend.kind, collection: (name: string) => this.collection(name) };
  }
}

export function localDataDir() {
  return path.resolve(/*turbopackIgnore: true*/ process.env.LOCAL_DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), ".data"));
}
