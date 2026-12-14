import "server-only";
import { ObjectId, type Db } from "mongodb";
import { badRequest, notFound } from "./api";
import { oid } from "./db";
import type { PlantDoc } from "./maintenance";

/** Resolve {targetType, areaId?, plantId?} into concrete ids; plant targets derive their area. */
export async function resolveTarget(
  db: Db,
  t: { targetType: "plant" | "area"; areaId?: string | null; plantId?: string | null }
): Promise<{ areaId: ObjectId; plantId: ObjectId | null }> {
  if (t.targetType === "plant") {
    const pid = oid(t.plantId ?? null);
    if (!pid) throw badRequest("მიუთითეთ მცენარე");
    const plant = await db.collection<PlantDoc>("plants").findOne({ _id: pid }, { projection: { areaId: 1 } });
    if (!plant) throw notFound("მცენარე ვერ მოიძებნა");
    return { areaId: plant.areaId, plantId: pid };
  }
  const aid = oid(t.areaId ?? null);
  if (!aid) throw badRequest("მიუთითეთ ტერიტორია");
  return { areaId: aid, plantId: null };
}

export async function assertPhotosExist(db: Db, ids: string[]) {
  const objIds = ids.map((i) => oid(i)).filter(Boolean) as ObjectId[];
  const n = await db.collection("photos.files").countDocuments({ _id: { $in: objIds } });
  if (n !== objIds.length || objIds.length !== ids.length) throw badRequest("ფოტო ვერ მოიძებნა");
  return objIds;
}
