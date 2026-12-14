import { requireUser } from "@/lib/auth";
import { badRequest, ok, route } from "@/lib/api";
import { savePhoto } from "@/lib/photo-store";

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
  const id = await savePhoto(Buffer.from(await file.arrayBuffer()), {
    filename: file.name || "photo.jpg",
    contentType: file.type,
    metadata: { uploadedBy: u.id, context: form?.get("context") ?? null },
  });
  return ok({ photoId: id.toString() }, { status: 201 });
});
