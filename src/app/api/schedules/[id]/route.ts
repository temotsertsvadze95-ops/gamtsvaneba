import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { notFound, ok, parseBody, route, type IdCtx } from "@/lib/api";
import { scheduleUpdateSchema } from "@/lib/schemas";
import { assertCanAssign, assertCanManageArea } from "@/lib/access";
import { createTask, refreshMaintenanceDates, type ScheduleDoc, type TaskDoc } from "@/lib/maintenance";

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const u = await requireUser("admin", "manager");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const coll = db.collection<ScheduleDoc>("schedules");
  const s = await coll.findOne({ _id: id });
  if (!s) throw notFound();
  await assertCanManageArea(db, u, s.areaId);
  const body = await parseBody(req, scheduleUpdateSchema);
  const $set: Partial<ScheduleDoc> = {};
  if (body.intervalDays !== undefined) $set.intervalDays = body.intervalDays;
  if (body.priority !== undefined) $set.priority = body.priority;
  if (body.notes !== undefined) $set.notes = body.notes;
  if (body.active !== undefined) $set.active = body.active;
  if (body.assigneeId !== undefined) $set.assigneeId = (await assertCanAssign(db, u, oid(body.assigneeId)))?._id ?? null;
  const updated = await coll.findOneAndUpdate({ _id: id }, { $set }, { returnDocument: "after" });
  const openTasks = db.collection<TaskDoc>("tasks");

  if (body.active === false) {
    // pausing removes the not-yet-started occurrence
    await openTasks.deleteMany({ scheduleId: id, status: "pending" });
    await refreshMaintenanceDates(db, { areaId: s.areaId });
  } else if (body.active === true && !s.active && updated) {
    const hasOpen = await openTasks.countDocuments({ scheduleId: id, status: { $ne: "completed" } });
    if (!hasOpen) {
      const due = updated.nextDueAt > new Date() ? updated.nextDueAt : new Date();
      await createTask(db, {
        type: updated.taskType, targetType: updated.targetType, areaId: updated.areaId, plantId: updated.plantId ?? null,
        assigneeId: updated.assigneeId ?? null, createdBy: u.id, priority: updated.priority, dueDate: due,
        notes: updated.notes, scheduleId: id,
      });
    }
  } else if (body.assigneeId !== undefined || body.priority !== undefined) {
    // propagate to the current open occurrence
    const upd: Partial<TaskDoc> = {};
    if ($set.assigneeId !== undefined) upd.assigneeId = $set.assigneeId;
    if ($set.priority) upd.priority = $set.priority;
    await openTasks.updateMany({ scheduleId: id, status: "pending" }, { $set: upd });
  }
  return ok({ schedule: updated });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const u = await requireUser("admin", "manager");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const s = await db.collection<ScheduleDoc>("schedules").findOne({ _id: id });
  if (!s) throw notFound();
  await assertCanManageArea(db, u, s.areaId);
  await db.collection("schedules").deleteOne({ _id: id });
  await db.collection("tasks").deleteMany({ scheduleId: id, status: "pending" });
  await refreshMaintenanceDates(db, { areaId: s.areaId });
  return ok({ ok: true });
});
