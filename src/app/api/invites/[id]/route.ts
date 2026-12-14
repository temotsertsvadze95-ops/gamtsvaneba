import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { notFound, ok, route, type IdCtx } from "@/lib/api";

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  await requireUser("admin");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  await db.collection("invites").deleteOne({ _id: id });
  return ok({ ok: true });
});
