import "server-only";
import crypto from "crypto";

/**
 * Minimal Cloudinary client over its REST API (no SDK needed for upload + folder wipe).
 * Configured by CLOUDINARY_URL="cloudinary://<api_key>:<api_secret>@<cloud_name>",
 * the value shown on the Cloudinary console dashboard.
 */
const FOLDER = "gamtsvaneba";

function config() {
  const raw = process.env.CLOUDINARY_URL;
  if (!raw) return null;
  const u = new URL(raw);
  return { cloud: u.hostname, key: decodeURIComponent(u.username), secret: decodeURIComponent(u.password) };
}

export const cloudinaryEnabled = () => !!config();

/** Upload bytes; returns the delivery URL. Public ids are random, so URLs are unguessable. */
export async function cloudinaryUpload(buffer: Buffer, contentType: string): Promise<{ url: string; publicId: string }> {
  const c = config()!;
  const timestamp = String(Math.floor(Date.now() / 1000));
  // signature = sha1 of the alphabetically sorted signed params + secret
  const signature = crypto.createHash("sha1").update(`folder=${FOLDER}&timestamp=${timestamp}${c.secret}`).digest("hex");
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(buffer)], { type: contentType }));
  form.set("folder", FOLDER);
  form.set("timestamp", timestamp);
  form.set("api_key", c.key);
  form.set("signature", signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/upload`, { method: "POST", body: form });
  const json = (await res.json().catch(() => ({}))) as { secure_url?: string; public_id?: string; error?: { message: string } };
  if (!res.ok || !json.secure_url) throw new Error(`Cloudinary upload failed: ${json.error?.message ?? res.status}`);
  return { url: json.secure_url, publicId: json.public_id! };
}

/** Delete every image in the app folder (used by seed/demo reset). */
export async function cloudinaryClear() {
  const c = config();
  if (!c) return;
  const auth = Buffer.from(`${c.key}:${c.secret}`).toString("base64");
  // shortcut: one call deletes at most 1000 images; loop on `next_cursor` if the folder grows past that
  await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/resources/image/upload?prefix=${FOLDER}/`, {
    method: "DELETE",
    headers: { Authorization: `Basic ${auth}` },
  });
}
