import { ObjectId, type Filter } from "mongodb";
import { getDb, nextCode, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, parseBody, route } from "@/lib/api";
import { areaSchema } from "@/lib/schemas";
import { isNewManager, type AreaDoc } from "@/lib/access";
import { escapeRegex } from "@/lib/enrich";

export const GET = route(async (req) => {
  const u = await requireUser();
  const sp = new URL(req.url).searchParams;
  const db = await getDb();
  const filter: Filter<AreaDoc> = {};
  // managers see the areas they are responsible for (unless ?all=1, e.g. for read-only lookups; a new manager with none sees all)
  if (u.role === "manager" && sp.get("all") !== "1" && !(await isNewManager(db, u))) filter.managerIds = u.id;
  const q = sp.get("q")?.trim();
  if (q) filter.$or = [{ name: { $regex: escapeRegex(q), $options: "i" } }, { address: { $regex: escapeRegex(q), $options: "i" } }, { code: { $regex: escapeRegex(q), $options: "i" } }];
  const type = sp.get("type");
  if (type) filter.type = type;
  const managerId = oid(sp.get("managerId"));
  if (managerId) filter.managerIds = managerId;

  const areas = await db.collection<AreaDoc>("areas").find(filter).sort({ name: 1 }).toArray();
  const areaIds = areas.map((a) => a._id);
  const [plants, taskCounts, covers] = await Promise.all([
    db.collection<{ areaId: ObjectId; health: string }>("plants").find({ areaId: { $in: areaIds } }, { projection: { areaId: 1, health: 1 } }).toArray(),
    db.collection("tasks").aggregate<{ _id: ObjectId; n: number }>([{ $match: { areaId: { $in: areaIds }, status: { $ne: "completed" } } }, { $group: { _id: "$areaId", n: { $sum: 1 } } }]).toArray(),
    // the newest field photo from finished work in each area, used as its list cover
    db.collection("tasks").aggregate<{ _id: ObjectId; photoIds: ObjectId[] }>([{ $match: { areaId: { $in: areaIds }, "photoIds.0": { $exists: true } } }, { $sort: { completedAt: -1, createdAt: -1 } }, { $group: { _id: "$areaId", photoIds: { $first: "$photoIds" } } }]).toArray(),
  ]);
  // per-area plant totals and health mix, so the list can show which area needs attention
  const health = new Map<string, Record<string, number>>();
  for (const p of plants) {
    const h = health.get(p.areaId.toString()) ?? {};
    h[p.health] = (h[p.health] ?? 0) + 1;
    health.set(p.areaId.toString(), h);
  }
  const pc = new Map([...health].map(([id, h]) => [id, Object.values(h).reduce((a, b) => a + b, 0)]));
  const tc = new Map(taskCounts.map((x) => [x._id.toString(), x.n]));
  const cover = new Map(covers.map((x) => [x._id.toString(), x.photoIds[0].toString()]));
  return ok({
    areas: areas.map((a) => ({ ...a, plantCount: pc.get(a._id.toString()) ?? 0, openTaskCount: tc.get(a._id.toString()) ?? 0, health: health.get(a._id.toString()) ?? {}, coverPhotoId: cover.get(a._id.toString()) ?? null })),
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
