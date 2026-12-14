/**
 * Local, file-backed stand-in for MongoDB — for development and testing only.
 *
 * Implements the subset of the MongoDB driver's `Db` / `Collection` API this app uses,
 * with real MongoDB query/update/aggregation semantics (via `mingo`). Each collection
 * is persisted as Extended JSON in `<LOCAL_DATA_DIR>/db/<collection>.json`, so data
 * survives page refreshes and server restarts.
 *
 * Switch to MongoDB Atlas by setting MONGODB_URI (see src/lib/db.ts) — no other code changes.
 */
import fs from "fs";
import path from "path";
import { find as mingoFind, aggregate as mingoAggregate, update as mingoUpdate } from "mingo";
import { BSON, ObjectId } from "mongodb";

type Doc = Record<string, unknown>;
type Filter = Record<string, unknown>;
type Update = Record<string, unknown>;

// ObjectIds are stored internally as tagged strings so mingo compares/sorts/groups them by value.
const OID = "\u0001oid:";

/** Deep-copies while converting ObjectIds to tagged strings (Dates are copied too) */
function encode(v: unknown): unknown {
  if (v instanceof Date) return new Date(v.getTime());
  if (v instanceof ObjectId) return OID + v.toHexString();
  if (v === null || typeof v !== "object" || v instanceof Date || v instanceof RegExp) return v;
  if (Array.isArray(v)) return v.map(encode);
  const out: Doc = {};
  for (const [k, val] of Object.entries(v)) if (val !== undefined) out[k] = encode(val);
  return out;
}

function decode(v: unknown): unknown {
  if (typeof v === "string" && v.startsWith(OID)) return new ObjectId(v.slice(OID.length));
  if (v === null || typeof v !== "object" || v instanceof Date || v instanceof RegExp) return v;
  if (Array.isArray(v)) return v.map(decode);
  const out: Doc = {};
  for (const [k, val] of Object.entries(v)) out[k] = decode(val);
  return out;
}

const clone = <T>(v: T): T => structuredClone(v);

function duplicateKeyError(coll: string, field: string, value: unknown) {
  return Object.assign(new Error(`E11000 duplicate key error collection: ${coll} index: ${field}_1 dup key: ${String(value)}`), {
    code: 11000,
  });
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
    // replacement document
    const id = doc._id;
    for (const k of Object.keys(doc)) delete doc[k];
    Object.assign(doc, update, { _id: id });
    return;
  }
  const { $setOnInsert: _ignored, ...rest } = update; // eslint-disable-line @typescript-eslint/no-unused-vars
  mingoUpdate(doc, rest as never, undefined, undefined, { cloneMode: "deep" });
}

class LocalCursor<T = Doc> {
  private _sort?: Record<string, 1 | -1>;
  private _limit = 0;
  private _skip = 0;
  constructor(private source: () => Doc[], private filter: Filter, private projection?: Record<string, 0 | 1>) {}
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
    let c = mingoFind(this.source(), encode(this.filter) as Filter, this.projection && Object.keys(this.projection).length ? this.projection : undefined);
    if (this._sort) c = c.sort(this._sort);
    if (this._skip) c = c.skip(this._skip);
    if (this._limit) c = c.limit(this._limit);
    return (c.all() as Doc[]).map((d) => decode(clone(d)) as T);
  }
}

class LocalCollection<T = Doc> {
  private docs: Doc[] | null = null;
  private loadedMtime = 0;
  readonly unique = new Set<string>();

  constructor(private store: LocalStore, readonly collectionName: string) {}

  private get file() {
    return path.join(/*turbopackIgnore: true*/ this.store.dbDir, `${encodeURIComponent(this.collectionName)}.json`);
  }

  /** Load from disk (and reload if another process — e.g. the seed script — changed the file). */
  private data(): Doc[] {
    let mtime = 0;
    try {
      mtime = fs.statSync(/*turbopackIgnore: true*/ this.file).mtimeMs;
    } catch {
      /* file does not exist yet */
    }
    if (this.docs === null || (mtime && mtime !== this.loadedMtime)) {
      this.docs = mtime ? (encode(BSON.EJSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ this.file, "utf8"), { relaxed: true })) as Doc[]) : [];
      this.loadedMtime = mtime;
    }
    return this.docs;
  }

  private persist() {
    fs.mkdirSync(/*turbopackIgnore: true*/ this.store.dbDir, { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(/*turbopackIgnore: true*/ tmp, BSON.EJSON.stringify(decode(this.docs ?? []) as Doc[], undefined, 1, { relaxed: true }));
    fs.renameSync(/*turbopackIgnore: true*/ tmp, this.file);
    this.loadedMtime = fs.statSync(/*turbopackIgnore: true*/ this.file).mtimeMs;
  }

  private match(filter: Filter = {}): Doc[] {
    return mingoFind(this.data(), encode(filter) as Filter).all() as Doc[];
  }

  private checkUnique(doc: Doc, ignore?: Doc) {
    for (const field of this.unique) {
      const v = doc[field];
      if (v === undefined) continue;
      if (this.data().some((d) => d !== ignore && d !== doc && d[field] === v)) throw duplicateKeyError(this.collectionName, field, v);
    }
  }

  // ── reads ────────────────────────────────────────────
  find(filter: Filter = {}, options: { projection?: Record<string, 0 | 1> } = {}) {
    return new LocalCursor<T>(() => this.data(), filter, options.projection);
  }

  async findOne(filter: Filter = {}, options: { projection?: Record<string, 0 | 1>; sort?: Record<string, 1 | -1> } = {}): Promise<T | null> {
    const c = this.find(filter, options).limit(1);
    if (options.sort) c.sort(options.sort);
    return (await c.toArray())[0] ?? null;
  }

  async countDocuments(filter: Filter = {}, options: { limit?: number } = {}) {
    const n = this.match(filter).length;
    return options.limit ? Math.min(n, options.limit) : n;
  }

  async estimatedDocumentCount() {
    return this.data().length;
  }

  aggregate<R = Doc>(pipeline: Doc[]) {
    return {
      toArray: async (): Promise<R[]> => (mingoAggregate(this.data(), encode(pipeline) as Doc[]) as Doc[]).map((d) => decode(clone(d)) as R),
    };
  }

  // ── writes ───────────────────────────────────────────
  async insertOne(doc: Doc) {
    if (doc._id === undefined) doc._id = new ObjectId(); // the driver mutates the input the same way
    const enc = encode(doc) as Doc;
    if (this.data().some((d) => d._id === enc._id)) throw duplicateKeyError(this.collectionName, "_id", enc._id);
    this.checkUnique(enc);
    this.data().push(enc);
    this.persist();
    return { acknowledged: true, insertedId: doc._id };
  }

  async insertMany(docs: Doc[]) {
    const ids: Record<number, unknown> = {};
    const all = this.data();
    const added: Doc[] = [];
    try {
      docs.forEach((doc, i) => {
        if (doc._id === undefined) doc._id = new ObjectId();
        const enc = encode(doc) as Doc;
        if (all.some((d) => d._id === enc._id)) throw duplicateKeyError(this.collectionName, "_id", enc._id);
        this.checkUnique(enc);
        all.push(enc);
        added.push(enc);
        ids[i] = doc._id;
      });
    } catch (e) {
      // ordered insert semantics: keep what was inserted before the failure
      this.persist();
      throw e;
    }
    this.persist();
    return { acknowledged: true, insertedCount: added.length, insertedIds: ids };
  }

  private updateDocs(filter: Filter, update: Update, many: boolean, upsert = false) {
    const targets = this.match(filter);
    const list = many ? targets : targets.slice(0, 1);
    for (const d of list) {
      const next = clone(d);
      applyUpdate(next, encode(update) as Update);
      next._id = d._id;
      this.checkUnique(next, d);
      Object.keys(d).forEach((k) => delete d[k]);
      Object.assign(d, next);
    }
    let upserted: Doc | null = null;
    if (!list.length && upsert) {
      upserted = encode(upsertBase(filter)) as Doc;
      applyUpdate(upserted, encode(update) as Update);
      if (upserted._id === undefined) upserted._id = encode(new ObjectId());
      this.checkUnique(upserted);
      this.data().push(upserted);
    }
    if (list.length || upserted) this.persist();
    return { matched: list, upserted };
  }

  async updateOne(filter: Filter, update: Update, options: { upsert?: boolean } = {}) {
    const r = this.updateDocs(filter, update, false, options.upsert);
    return { acknowledged: true, matchedCount: r.matched.length, modifiedCount: r.matched.length, upsertedCount: r.upserted ? 1 : 0, upsertedId: r.upserted ? decode(r.upserted._id) : null };
  }

  async updateMany(filter: Filter, update: Update, options: { upsert?: boolean } = {}) {
    const r = this.updateDocs(filter, update, true, options.upsert);
    return { acknowledged: true, matchedCount: r.matched.length, modifiedCount: r.matched.length, upsertedCount: r.upserted ? 1 : 0, upsertedId: r.upserted ? decode(r.upserted._id) : null };
  }

  async findOneAndUpdate(filter: Filter, update: Update, options: { returnDocument?: "before" | "after"; upsert?: boolean } = {}): Promise<T | null> {
    const before = this.match(filter)[0];
    const beforeCopy = before ? clone(before) : null;
    const r = this.updateDocs(filter, update, false, options.upsert);
    const after = r.matched[0] ?? r.upserted;
    const out = options.returnDocument === "after" ? after : beforeCopy;
    return out ? (decode(clone(out)) as T) : null;
  }

  async findOneAndDelete(filter: Filter): Promise<T | null> {
    const d = this.match(filter)[0];
    if (!d) return null;
    this.docs = this.data().filter((x) => x !== d);
    this.persist();
    return decode(clone(d)) as T;
  }

  async deleteOne(filter: Filter) {
    const d = this.match(filter)[0];
    if (d) {
      this.docs = this.data().filter((x) => x !== d);
      this.persist();
    }
    return { acknowledged: true, deletedCount: d ? 1 : 0 };
  }

  async deleteMany(filter: Filter = {}) {
    const hit = new Set(this.match(filter));
    if (hit.size) {
      this.docs = this.data().filter((x) => !hit.has(x));
      this.persist();
    }
    return { acknowledged: true, deletedCount: hit.size };
  }

  async bulkWrite(ops: Doc[]) {
    let modified = 0;
    for (const op of ops) {
      if (op.updateOne) {
        const u = op.updateOne as { filter: Filter; update: Update; upsert?: boolean };
        modified += this.updateDocs(u.filter, u.update, false, u.upsert).matched.length;
      } else if (op.updateMany) {
        const u = op.updateMany as { filter: Filter; update: Update; upsert?: boolean };
        modified += this.updateDocs(u.filter, u.update, true, u.upsert).matched.length;
      } else if (op.insertOne) {
        await this.insertOne((op.insertOne as { document: Doc }).document);
      } else if (op.deleteOne) {
        await this.deleteOne((op.deleteOne as { filter: Filter }).filter);
      } else if (op.deleteMany) {
        await this.deleteMany((op.deleteMany as { filter: Filter }).filter);
      } else {
        throw new Error(`local store: unsupported bulkWrite op ${Object.keys(op)[0]}`);
      }
    }
    return { acknowledged: true, modifiedCount: modified };
  }

  // ── admin ────────────────────────────────────────────
  async createIndex(spec: Record<string, unknown>, options: { unique?: boolean } = {}) {
    const fields = Object.keys(spec);
    if (options.unique && fields.length === 1) this.unique.add(fields[0]);
    return fields.map((f) => `${f}_1`).join("_");
  }

  async drop() {
    this.docs = [];
    try {
      fs.unlinkSync(/*turbopackIgnore: true*/ this.file);
    } catch {
      /* already gone */
    }
    this.loadedMtime = 0;
    return true;
  }
}

export class LocalStore {
  private collections = new Map<string, LocalCollection>();
  constructor(readonly rootDir: string) {}

  get dbDir() {
    return path.join(/*turbopackIgnore: true*/ this.rootDir, "db");
  }
  get photosDir() {
    return path.join(/*turbopackIgnore: true*/ this.rootDir, "photos");
  }

  collection<T = Doc>(name: string): LocalCollection<T> {
    let c = this.collections.get(name);
    if (!c) {
      c = new LocalCollection(this, name);
      this.collections.set(name, c);
    }
    return c as unknown as LocalCollection<T>;
  }

  /** Minimal Db-like facade (`db.collection(name)`) */
  asDb() {
    return { databaseName: "local", collection: (name: string) => this.collection(name) };
  }
}

export function localDataDir() {
  return path.resolve(/*turbopackIgnore: true*/ process.env.LOCAL_DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), ".data"));
}
