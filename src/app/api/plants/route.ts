import { ObjectId, type Filter } from "mongodb";
import { getDb, nextCode, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, parseBody, route, badRequest } from "@/lib/api";
import { plantSchema } from "@/lib/schemas";
import { assertCanManageArea, isNewManager, managedAreaIds } from "@/lib/access";
import type { PlantDoc } from "@/lib/maintenance";
import { enrich, escapeRegex } from "@/lib/enrich";

export const GET = route(async (req) => {
  const u = await requireUser();
  const sp = new URL(req.url).searchParams;
  const db = await getDb();
  const filter: Filter<PlantDoc> = {};
  const areaId = oid(sp.get("areaId"));
  if (areaId) filter.areaId = areaId;
  else if (u.role === "manager" && sp.get("all") !== "1" && !(await isNewManager(db, u))) filter.areaId = { $in: (await managedAreaIds(db, u)) ?? [] };
  const speciesId = oid(sp.get("speciesId"));
  if (speciesId) filter.speciesId = speciesId;
  const health = sp.get("health");
  if (health) filter.health = health;
  const q = sp.get("q")?.trim();
  if (q) filter.tagId = { $regex: escapeRegex(q), $options: "i" };
  if (sp.get("due") === "1") filter.nextMaintenanceAt = { $lte: new Date() };
  const limit = Math.min(Number(sp.get("limit")) || 300, 1000);

  const [plants, total] = await Promise.all([
    db.collection<PlantDoc>("plants").find(filter).sort({ tagId: 1 }).limit(limit).toArray(),
    db.collection<PlantDoc>("plants").countDocuments(filter),
  ]);
  return ok({ plants: await enrich(db, plants), total });
});

export const POST = route(async (req) => {
  const u = await requireUser("admin", "manager");
  const body = await parseBody(req, plantSchema);
  const db = await getDb();
  const areaId = new ObjectId(body.areaId);
  await assertCanManageArea(db, u, areaId);
  const speciesId = new ObjectId(body.speciesId);
  if (!(await db.collection("species").findOne({ _id: speciesId }))) throw badRequest("სახეობა ვერ მოიძებნა");
  const now = new Date();
  const doc: PlantDoc = {
    _id: new ObjectId(),
    tagId: await nextCode("plant"),
    areaId,
    speciesId,
    plantedAt: body.plantedAt ?? null,
    health: body.health,
    location: body.location ?? null,
    notes: body.notes,
    lastMaintenanceAt: null,
    nextMaintenanceAt: null,
    createdBy: u.id,
    createdAt: now,
  };
  await db.collection<PlantDoc>("plants").insertOne(doc);
  await db.collection("healthLogs").insertOne({ plantId: doc._id, status: doc.health, note: "რეგისტრაცია", userId: u.id, createdAt: now });
  return ok({ plant: doc }, { status: 201 });
});
