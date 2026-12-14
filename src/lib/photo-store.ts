import "server-only";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { GridFSBucket, ObjectId } from "mongodb";
import { getDb, getLocalStore, storeKind } from "./db";

/**
 * Photo storage: MongoDB GridFS in production, plain files in .data/photos for the local store.
 * Both keep a `photos.files` metadata record with the same shape, so other code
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

export async function savePhoto(buffer: Buffer, opts: { filename: string; contentType: string; metadata?: Record<string, unknown> }): Promise<ObjectId> {
  const metadata = { ...opts.metadata, contentType: opts.contentType };
  if (storeKind() === "local") {
    const store = getLocalStore();
    const id = new ObjectId();
    fs.mkdirSync(/*turbopackIgnore: true*/ store.photosDir, { recursive: true });
    fs.writeFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ store.photosDir, `${id.toHexString()}.${EXT[opts.contentType] ?? "bin"}`), buffer);
    const db = await getDb();
    await db.collection<PhotoMeta>("photos.files").insertOne({ _id: id, filename: opts.filename, length: buffer.length, uploadDate: new Date(), metadata });
    return id;
  }
  const db = await getDb();
  const bucket = new GridFSBucket(db, { bucketName: "photos" });
  const upload = bucket.openUploadStream(opts.filename, { metadata });
  await new Promise<void>((resolve, reject) => {
    Readable.from(buffer).pipe(upload).on("finish", () => resolve()).on("error", reject);
  });
  return upload.id as ObjectId;
}

export async function getPhotoMeta(id: ObjectId): Promise<PhotoMeta | null> {
  const db = await getDb();
  return db.collection<PhotoMeta>("photos.files").findOne({ _id: id });
}

/** Web stream of the photo bytes */
export async function openPhoto(meta: PhotoMeta): Promise<ReadableStream> {
  if (storeKind() === "local") {
    const file = path.join(/*turbopackIgnore: true*/ getLocalStore().photosDir, `${meta._id.toHexString()}.${EXT[meta.metadata.contentType] ?? "bin"}`);
    return Readable.toWeb(fs.createReadStream(/*turbopackIgnore: true*/ file)) as ReadableStream;
  }
  const db = await getDb();
  const bucket = new GridFSBucket(db, { bucketName: "photos" });
  return Readable.toWeb(bucket.openDownloadStream(meta._id)) as ReadableStream;
}

/** Remove every stored photo (used by `npm run seed -- --reset`) */
export async function clearPhotos() {
  const db = await getDb();
  if (storeKind() === "local") {
    fs.rmSync(/*turbopackIgnore: true*/ getLocalStore().photosDir, { recursive: true, force: true });
    await db.collection("photos.files").drop().catch(() => {});
    return;
  }
  await db.collection("photos.files").drop().catch(() => {});
  await db.collection("photos.chunks").drop().catch(() => {});
}
