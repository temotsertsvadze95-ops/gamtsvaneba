import { Readable } from "stream";
import { getPhotoBucket } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { badRequest, ok, route } from "@/lib/api";

// Vercel serverless request bodies are limited to ~4.5 MB; the client compresses images before upload.
const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export const POST = route(async (req) => {
  const u = await requireUser();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw badRequest("ფაილი არ არის მითითებული");
  if (!ALLOWED.includes(file.type)) throw badRequest("დაშვებულია მხოლოდ JPG, PNG ან WEBP");
  if (file.size > MAX_BYTES) throw badRequest("ფოტო ძალიან დიდია (მაქს. 4MB)");
  const bucket = await getPhotoBucket();
  const buffer = Buffer.from(await file.arrayBuffer());
  const upload = bucket.openUploadStream(file.name || "photo.jpg", {
    metadata: { contentType: file.type, uploadedBy: u.id, context: form?.get("context") ?? null },
  });
  await new Promise<void>((resolve, reject) => {
    Readable.from(buffer).pipe(upload).on("finish", () => resolve()).on("error", reject);
  });
  return ok({ photoId: upload.id.toString() }, { status: 201 });
});
