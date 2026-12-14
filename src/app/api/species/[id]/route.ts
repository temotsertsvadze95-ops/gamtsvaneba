import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { badRequest, notFound, ok, parseBody, route, type IdCtx } from "@/lib/api";
import { speciesSchema } from "@/lib/schemas";

export const PATCH = route<IdCtx>(async (req, { params }) => {
  await requireUser("admin");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const body = await parseBody(req, speciesSchema.partial());
  const db = await getDb();
  const res = await db.collection("species").findOneAndUpdate({ _id: id }, { $set: { ...body, updatedAt: new Date() } }, { returnDocument: "after" });
  if (!res) throw notFound();
  return ok({ species: res });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  await requireUser("admin");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  if (await db.collection("plants").countDocuments({ speciesId: id }, { limit: 1 }))
    throw badRequest("სახეობა გამოიყენება მცენარეებში და ვერ წაიშლება");
  await db.collection("species").deleteOne({ _id: id });
  return ok({ ok: true });
});
