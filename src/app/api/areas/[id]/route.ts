import { ObjectId } from "mongodb";
import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { badRequest, notFound, ok, parseBody, route, type IdCtx } from "@/lib/api";
import { areaSchema } from "@/lib/schemas";
import { assertCanManageArea, canManageArea, getAreaOr404, type AreaDoc } from "@/lib/access";
import { notify } from "@/lib/notify";

export const GET = route<IdCtx>(async (_req, { params }) => {
  const u = await requireUser();
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const area = await getAreaOr404(db, id);
  const [healthAgg, managers] = await Promise.all([
    db.collection("plants").aggregate<{ _id: string; n: number }>([{ $match: { areaId: id } }, { $group: { _id: "$health", n: { $sum: 1 } } }]).toArray(),
    db.collection("users").find({ _id: { $in: area.managerIds } }, { projection: { name: 1, email: 1 } }).toArray(),
  ]);
  return ok({
    area,
    managers,
    healthCounts: Object.fromEntries(healthAgg.map((h) => [h._id, h.n])),
    canManage: canManageArea(u, area),
  });
});

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const u = await requireUser("admin", "manager");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const before = await assertCanManageArea(db, u, id);
  const body = await parseBody(req, areaSchema.partial());
  const $set: Partial<AreaDoc> = { updatedAt: new Date() };
  for (const k of ["name", "type", "address", "description"] as const) if (body[k] !== undefined) $set[k] = body[k] as string;
  if (body.location !== undefined) $set.location = body.location ?? null;
  if (body.sizeSqm !== undefined) $set.sizeSqm = body.sizeSqm ?? null;
  // only admins can change who manages an area
  if (body.managerIds !== undefined && u.role === "admin") $set.managerIds = body.managerIds.map((m) => new ObjectId(m));
  const area = await db.collection<AreaDoc>("areas").findOneAndUpdate({ _id: id }, { $set }, { returnDocument: "after" });
  if ($set.managerIds) {
    const added = $set.managerIds.filter((m) => !before.managerIds.some((b) => b.equals(m)));
    await notify(db, added, { title: "ახალი ტერიტორია", body: `თქვენ დაგენიშნათ: ${area?.name}`, link: `/areas/${id}` });
  }
  return ok({ area });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  await requireUser("admin");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  if (await db.collection("plants").countDocuments({ areaId: id }, { limit: 1 }))
    throw badRequest("ტერიტორიაზე რეგისტრირებულია მცენარეები — ჯერ წაშალეთ ან გადაიტანეთ ისინი");
  await Promise.all([
    db.collection("areas").deleteOne({ _id: id }),
    db.collection("tasks").deleteMany({ areaId: id }),
    db.collection("schedules").deleteMany({ areaId: id }),
    db.collection("issues").deleteMany({ areaId: id }),
  ]);
  return ok({ ok: true });
});
