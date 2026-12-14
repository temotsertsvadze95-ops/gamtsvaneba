import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { badRequest, forbidden, notFound, ok, parseBody, route, type IdCtx } from "@/lib/api";
import { taskStatusSchema } from "@/lib/schemas";
import { canManageArea, getAreaOr404 } from "@/lib/access";
import { onTaskCompleted, refreshMaintenanceDates, type PlantDoc, type TaskDoc } from "@/lib/maintenance";
import { assertPhotosExist } from "@/lib/targets";
import { notify } from "@/lib/notify";

/**
 * Status workflow: pending → in_progress → completed.
 * Completing requires at least one photo as proof. Only managers/admins can reopen a completed task.
 */
export const POST = route<IdCtx>(async (req, { params }) => {
  const u = await requireUser();
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const tasks = db.collection<TaskDoc>("tasks");
  const task = await tasks.findOne({ _id: id });
  if (!task) throw notFound("დავალება ვერ მოიძებნა");
  const area = await getAreaOr404(db, task.areaId);
  const manage = canManageArea(u, area);
  const isAssignee = task.assigneeId?.equals(u.id) ?? false;
  if (!manage && !isAssignee) throw forbidden();

  const body = await parseBody(req, taskStatusSchema);
  const now = new Date();

  if (task.status === "completed" && body.status !== "completed") {
    if (!manage) throw forbidden("დასრულებული დავალების ხელახლა გახსნა მხოლოდ მენეჯერს შეუძლია");
    await tasks.updateOne({ _id: id }, { $set: { status: body.status, completedAt: null, updatedAt: now } });
    await refreshMaintenanceDates(db, { areaId: task.areaId });
    return ok({ task: await tasks.findOne({ _id: id }) });
  }
  if (task.status === "completed") throw badRequest("დავალება უკვე დასრულებულია");

  if (body.status === "in_progress" || body.status === "pending") {
    const $set: Partial<TaskDoc> = { status: body.status, updatedAt: now };
    if (body.status === "in_progress") {
      $set.startedAt = task.startedAt ?? now;
      // claim unassigned task
      if (!task.assigneeId) $set.assigneeId = u.id;
    }
    await tasks.updateOne({ _id: id }, { $set });
    return ok({ task: await tasks.findOne({ _id: id }) });
  }

  // completed
  const photoIds = await assertPhotosExist(db, body.photoIds ?? []);
  if (!photoIds.length) throw badRequest("დავალების დასასრულებლად საჭიროა მინიმუმ ერთი ფოტო");
  const completed = await tasks.findOneAndUpdate(
    { _id: id, status: { $ne: "completed" } },
    {
      $set: {
        status: "completed",
        completedAt: now,
        startedAt: task.startedAt ?? now,
        completionNote: body.note,
        completedBy: u.id,
        assigneeId: task.assigneeId ?? u.id,
        updatedAt: now,
      },
      $push: { photoIds: { $each: photoIds } },
    },
    { returnDocument: "after" }
  );
  if (!completed) throw badRequest("დავალება უკვე დასრულებულია");

  // optional health report as part of completion (plant tasks)
  if (body.plantHealth && task.plantId && task.type !== "replacement") {
    const plant = await db.collection<PlantDoc>("plants").findOne({ _id: task.plantId });
    if (plant) {
      await db.collection("healthLogs").insertOne({
        plantId: plant._id, status: body.plantHealth, previousStatus: plant.health,
        note: body.note, photoId: photoIds[0], userId: u.id, taskId: id, createdAt: now,
      });
      await db.collection("plants").updateOne({ _id: plant._id }, { $set: { health: body.plantHealth, updatedAt: now } });
    }
  }

  await onTaskCompleted(db, completed, u.id);
  if (!completed.createdBy.equals(u.id)) {
    await notify(db, [completed.createdBy], { title: "დავალება დასრულდა", body: `${completed.title} — ${u.name}`, link: `/tasks/${id}` });
  }
  return ok({ task: completed });
});
