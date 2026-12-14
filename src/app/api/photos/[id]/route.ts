import { oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { notFound, route, type IdCtx } from "@/lib/api";
import { getPhotoMeta, openPhoto } from "@/lib/photo-store";

export const GET = route<IdCtx>(async (_req, { params }) => {
  await requireUser();
  const id = oid((await params).id);
  if (!id) throw notFound();
  const meta = await getPhotoMeta(id);
  if (!meta) throw notFound("ფოტო ვერ მოიძებნა");
  return new Response(await openPhoto(meta), {
    headers: {
      "Content-Type": meta.metadata?.contentType || "image/jpeg",
      "Content-Length": String(meta.length),
      // photos are immutable; private because they require auth
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
});
