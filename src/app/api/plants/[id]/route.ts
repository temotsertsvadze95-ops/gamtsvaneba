import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { badRequest, notFound, ok, parseBody, route, type IdCtx } from "@/lib/api";
import { plantSchema } from "@/lib/schemas";
import { assertCanManageArea, canManageArea, getAreaOr404 } from "@/lib/access";
import type { PlantDoc, ScheduleDoc, TaskDoc } from "@/lib/maintenance";
import { refreshMaintenanceDates } from "@/lib/maintenance";
import { enrich } from "@/lib/enrich";
import type { Db } from "mongodb";

/** Accepts a Mongo id or a tag id (T-00001), so QR codes can encode a readable URL */
async function findPlant(db: Db, key: string) {
  const id = oid(key);
  const plants = db.collection<PlantDoc>("plants");
  const plant = id ? await plants.findOne({ _id: id }) : await plants.findOne({ tagId: key.toUpperCase() });
  if (!plant) throw notFound("მცენარე ვერ მოიძებნა");
  return plant;
}

export const GET = route<IdCtx>(async (_req, { params }) => {
  const u = await requireUser();
  const db = await getDb();
  const plant = await findPlant(db, decodeURIComponent((await params).id));
  const area = await getAreaOr404(db, plant.areaId);
  // sign-up sample tasks are practice copies: only their own assignee sees them on a plant
  const notOthersSample = { $nor: [{ sample: true, assigneeId: { $ne: u.id } }] };
  const [species, logs, tasks, schedules] = await Promise.all([
    db.collection("species").findOne({ _id: plant.speciesId }),
    db.collection("healthLogs").find({ plantId: plant._id }).sort({ createdAt: -1 }).limit(50).toArray(),
    db.collection<TaskDoc>("tasks")
      .find({
        status: { $ne: "completed" },
        $or: [{ plantId: plant._id }, { areaId: plant.areaId, targetType: "area" }],
        ...notOthersSample,
      })
      .sort({ dueDate: 1 })
      .limit(30)
      .toArray(),
    db.collection<ScheduleDoc>("schedules").find({ $or: [{ plantId: plant._id }, { areaId: plant.areaId, targetType: "area" }], active: true }).toArray(),
  ]);
  const recent = await db.collection<TaskDoc>("tasks").find({ plantId: plant._id, status: "completed", ...notOthersSample }).sort({ completedAt: -1 }).limit(10).toArray();
  const userIds = logs.map((l) => l.userId);
  const users = await db.collection("users").find({ _id: { $in: userIds } }, { projection: { name: 1 } }).toArray();
  const names = new Map(users.map((x) => [x._id.toString(), x.name as string]));
  return ok({
    plant,
    area: { _id: area._id, name: area.name, code: area.code, address: area.address },
    species,
    healthLogs: logs.map((l) => ({ ...l, userName: names.get(l.userId?.toString()) })),
    openTasks: await enrich(db, tasks),
    recentTasks: await enrich(db, recent),
    schedules,
    canManage: canManageArea(u, area),
  });
});

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const u = await requireUser("admin", "manager");
  const db = await getDb();
  const plant = await findPlant(db, (await params).id);
  await assertCanManageArea(db, u, plant.areaId);
  const body = await parseBody(req, plantSchema.partial());
  const $set: Partial<PlantDoc> = { updatedAt: new Date() };
  if (body.areaId) {
    const newArea = oid(body.areaId)!;
    await assertCanManageArea(db, u, newArea);
    $set.areaId = newArea;
  }
  if (body.speciesId) $set.speciesId = oid(body.speciesId)!;
  if (body.plantedAt !== undefined) $set.plantedAt = body.plantedAt ?? null;
  if (body.location !== undefined) $set.location = body.location ?? null;
  if (body.notes !== undefined) $set.notes = body.notes;
  if (body.health && body.health !== plant.health) {
    $set.health = body.health;
    await db.collection("healthLogs").insertOne({ plantId: plant._id, status: body.health, previousStatus: plant.health, note: "რედაქტირება", userId: u.id, createdAt: new Date() });
  }
  const updated = await db.collection<PlantDoc>("plants").findOneAndUpdate({ _id: plant._id }, { $set }, { returnDocument: "after" });
  if ($set.areaId && !$set.areaId.equals(plant.areaId)) {
    await refreshMaintenanceDates(db, { areaId: plant.areaId });
    await refreshMaintenanceDates(db, { areaId: $set.areaId });
  }
  return ok({ plant: updated });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const u = await requireUser("admin", "manager");
  const db = await getDb();
  const plant = await findPlant(db, (await params).id);
  const area = await getAreaOr404(db, plant.areaId);
  if (!canManageArea(u, area)) throw badRequest("წაშლის უფლება არ გაქვთ");
  await Promise.all([
    db.collection("plants").deleteOne({ _id: plant._id }),
    db.collection("healthLogs").deleteMany({ plantId: plant._id }),
    db.collection("tasks").deleteMany({ plantId: plant._id, status: { $ne: "completed" } }),
    db.collection("schedules").deleteMany({ plantId: plant._id }),
  ]);
  return ok({ ok: true });
});
