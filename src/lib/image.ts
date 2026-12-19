"use client";
import { safeFetch } from "./fetcher";

/** Downscale + re-encode an image in the browser so uploads stay well under Vercel's 4.5 MB body limit */
export async function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", quality));
}

export async function uploadPhoto(file: File, context?: string): Promise<string> {
  const blob = await compressImage(file);
  const fd = new FormData();
  fd.append("file", new File([blob], (file.name || "photo").replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }));
  if (context) fd.append("context", context);
  let res = await safeFetch("/api/photos", { method: "POST", body: fd, credentials: "same-origin" });
  if (res.status === 401) {
    await safeFetch("/api/auth/refresh", { method: "POST" });
    res = await safeFetch("/api/photos", { method: "POST", body: fd, credentials: "same-origin" });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "ფოტოს ატვირთვა ვერ მოხერხდა");
  return data.photoId as string;
}
