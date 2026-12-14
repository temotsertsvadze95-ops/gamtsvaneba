import "server-only";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { GridFSBucket, ObjectId } from "mongodb";
import { getDb, getEmbeddedStore, storeKind } from "./db";
import { FileBackend } from "./local-store";
import { RedisBackend } from "./redis-backend";

/**
 * Photo storage:
 *   mongodb → GridFS ("photos" bucket)
 *   redis   → Upstash Redis key per photo (temporary testing on Vercel)
 *   local   → files in .data/photos
 * All three keep a `photos.files` metadata record of the same shape, so other code
 * (e.g. assertPhotosExist) works unchanged.
 */
export interface PhotoMeta {
  _id: ObjectId;
  filename: string;
  length: number;
  uploadDate: Date;
  metadata: { contentType: string; [k: string]: unknown };
}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function fileBackend() {
  const b = getEmbeddedStore().backend;
  return b instanceof FileBackend ? b : null;
}
function redisBackend() {
  const b = getEmbeddedStore().backend;
  return b instanceof RedisBackend ? b : null;
}
function localPath(dir: string, meta: Pick<PhotoMeta, "_id" | "metadata">) {
  return path.join(/*turbopackIgnore: true*/ dir, `${meta._id.toHexString()}.${EXT[meta.metadata.contentType] ?? "bin"}`);
}
const photosDir = (b: FileBackend) => path.join(/*turbopackIgnore: true*/ b.rootDir, "photos");

export async function savePhoto(buffer: Buffer, opts: { filename: string; contentType: string; metadata?: Record<string, unknown> }): Promise<ObjectId> {
  const metadata = { ...opts.metadata, contentType: opts.contentType };
  const db = await getDb();
  if (storeKind() === "mongodb") {
    const bucket = new GridFSBucket(db, { bucketName: "photos" });
    const upload = bucket.openUploadStream(opts.filename, { metadata });
    await new Promise<void>((resolve, reject) => {
      Readable.from(buffer).pipe(upload).on("finish", () => resolve()).on("error", reject);
    });
    return upload.id as ObjectId;
  }
  const meta: PhotoMeta = { _id: new ObjectId(), filename: opts.filename, length: buffer.length, uploadDate: new Date(), metadata };
  const rb = redisBackend();
  const fb = fileBackend();
  if (rb) await rb.putPhoto(meta._id.toHexString(), buffer);
  else if (fb) {
    fs.mkdirSync(/*turbopackIgnore: true*/ photosDir(fb), { recursive: true });
    fs.writeFileSync(/*turbopackIgnore: true*/ localPath(photosDir(fb), meta), buffer);
  }
  // bytes first, then metadata: a photo id never points at missing bytes
  await db.collection<PhotoMeta>("photos.files").insertOne(meta);
  return meta._id;
}

export async function getPhotoMeta(id: ObjectId): Promise<PhotoMeta | null> {
  const db = await getDb();
  return db.collection<PhotoMeta>("photos.files").findOne({ _id: id });
}

/** Web stream of the photo bytes */
export async function openPhoto(meta: PhotoMeta): Promise<ReadableStream> {
  const kind = storeKind();
  if (kind === "mongodb") {
    const db = await getDb();
    return Readable.toWeb(new GridFSBucket(db, { bucketName: "photos" }).openDownloadStream(meta._id)) as ReadableStream;
  }
  const rb = redisBackend();
  if (rb) {
    const bytes = await rb.getPhoto(meta._id.toHexString());
    if (!bytes) throw new Error("photo bytes missing");
    return Readable.toWeb(Readable.from(bytes)) as ReadableStream;
  }
  return Readable.toWeb(fs.createReadStream(/*turbopackIgnore: true*/ localPath(photosDir(fileBackend()!), meta))) as ReadableStream;
}

/** Remove every stored photo (used by `npm run seed -- --reset`) */
export async function clearPhotos() {
  const db = await getDb();
  await db.collection("photos.files").drop().catch(() => {});
  const kind = storeKind();
  if (kind === "mongodb") {
    await db.collection("photos.chunks").drop().catch(() => {});
    return;
  }
  const rb = redisBackend();
  if (rb) return rb.clearPhotos();
  fs.rmSync(/*turbopackIgnore: true*/ photosDir(fileBackend()!), { recursive: true, force: true });
}
