import { ObjectId, type Filter } from "mongodb";
import { getDb, nextCode, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, parseBody, route } from "@/lib/api";
import { areaSchema } from "@/lib/schemas";
import type { AreaDoc } from "@/lib/access";
import { escapeRegex } from "@/lib/enrich";

export const GET = route(async (req) => {
  const u = await requireUser();
  const sp = new URL(req.url).searchParams;
  const db = await getDb();
  const filter: Filter<AreaDoc> = {};
  // managers see the areas they are responsible for (unless ?all=1, e.g. for read-only lookups)
  if (u.role === "manager" && sp.get("all") !== "1") filter.managerIds = u.id;
  const q = sp.get("q")?.trim();
  if (q) filter.$or = [{ name: { $regex: escapeRegex(q), $options: "i" } }, { address: { $regex: escapeRegex(q), $options: "i" } }, { code: { $regex: escapeRegex(q), $options: "i" } }];
  const type = sp.get("type");
  if (type) filter.type = type;
  const managerId = oid(sp.get("managerId"));
  if (managerId) filter.managerIds = managerId;

  const areas = await db.collection<AreaDoc>("areas").find(filter).sort({ name: 1 }).toArray();
  const areaIds = areas.map((a) => a._id);
  const [plantCounts, taskCounts] = await Promise.all([
    db.collection("plants").aggregate<{ _id: ObjectId; n: number }>([{ $match: { areaId: { $in: areaIds } } }, { $group: { _id: "$areaId", n: { $sum: 1 } } }]).toArray(),
    db.collection("tasks").aggregate<{ _id: ObjectId; n: number }>([{ $match: { areaId: { $in: areaIds }, status: { $ne: "completed" } } }, { $group: { _id: "$areaId", n: { $sum: 1 } } }]).toArray(),
  ]);
  const pc = new Map(plantCounts.map((x) => [x._id.toString(), x.n]));
  const tc = new Map(taskCounts.map((x) => [x._id.toString(), x.n]));
  return ok({
    areas: areas.map((a) => ({ ...a, plantCount: pc.get(a._id.toString()) ?? 0, openTaskCount: tc.get(a._id.toString()) ?? 0 })),
  });
});

export const POST = route(async (req) => {
  const u = await requireUser("admin");
  const body = await parseBody(req, areaSchema);
  const db = await getDb();
  const doc: AreaDoc & { createdBy: ObjectId } = {
    _id: new ObjectId(),
    code: await nextCode("area"),
    name: body.name,
    type: body.type,
    address: body.address,
    location: body.location ?? null,
    description: body.description,
    sizeSqm: body.sizeSqm ?? null,
    managerIds: (body.managerIds ?? []).map((m) => new ObjectId(m)),
    createdBy: u.id,
    createdAt: new Date(),
  };
  await db.collection<AreaDoc>("areas").insertOne(doc);
  return ok({ area: doc }, { status: 201 });
});
