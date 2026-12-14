import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { notFound, ok, parseBody, route, type IdCtx } from "@/lib/api";
import { healthLogSchema } from "@/lib/schemas";
import type { PlantDoc } from "@/lib/maintenance";
import { getAreaOr404 } from "@/lib/access";
import { areaSupervisors, notify } from "@/lib/notify";
import { HEALTH_LABELS, type HealthStatus } from "@/lib/constants";

/** Any signed-in user (incl. employees in the field) can report a plant's current health */
export const POST = route<IdCtx>(async (req, { params }) => {
  const u = await requireUser();
  const db = await getDb();
  const key = (await params).id;
  const id = oid(key);
  const plants = db.collection<PlantDoc>("plants");
  const plant = id ? await plants.findOne({ _id: id }) : await plants.findOne({ tagId: key.toUpperCase() });
  if (!plant) throw notFound("მცენარე ვერ მოიძებნა");
  const body = await parseBody(req, healthLogSchema);
  const now = new Date();
  const log = {
    plantId: plant._id,
    status: body.status,
    previousStatus: plant.health,
    note: body.note,
    photoId: oid(body.photoId ?? null),
    userId: u.id,
    createdAt: now,
  };
  await db.collection("healthLogs").insertOne(log);
  await plants.updateOne({ _id: plant._id }, { $set: { health: body.status, updatedAt: now } });

  if ((body.status === "damaged" || body.status === "dried_out") && body.status !== plant.health) {
    const area = await getAreaOr404(db, plant.areaId);
    const targets = (await areaSupervisors(db, area.managerIds)).filter((x) => !x.equals(u.id));
    await notify(db, targets, {
      title: `მცენარე ${plant.tagId}: ${HEALTH_LABELS[body.status as HealthStatus]}`,
      body: `${u.name} — ${area.name}${body.note ? `: ${body.note}` : ""}`,
      link: `/plants/${plant._id}`,
    });
  }
  return ok({ log }, { status: 201 });
});
