import { getPhotoBucket, getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { notFound, route, type IdCtx } from "@/lib/api";
import { Readable } from "stream";

export const GET = route<IdCtx>(async (_req, { params }) => {
  await requireUser();
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const file = await db.collection("photos.files").findOne({ _id: id });
  if (!file) throw notFound("ფოტო ვერ მოიძებნა");
  const bucket = await getPhotoBucket();
  const stream = Readable.toWeb(bucket.openDownloadStream(id)) as ReadableStream;
  return new Response(stream, {
    headers: {
      "Content-Type": (file.metadata?.contentType as string) || "image/jpeg",
      "Content-Length": String(file.length),
      // photos are immutable; private because they require auth
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
});
