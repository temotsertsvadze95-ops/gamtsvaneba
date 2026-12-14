import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { forbidden, notFound, ok, parseBody, route, type IdCtx } from "@/lib/api";
import { taskUpdateSchema } from "@/lib/schemas";
import { assertCanAssign, assertCanManageArea, canManageArea, getAreaOr404 } from "@/lib/access";
import { refreshMaintenanceDates, type TaskDoc } from "@/lib/maintenance";
import { enrich } from "@/lib/enrich";
import { notify } from "@/lib/notify";

export const GET = route<IdCtx>(async (_req, { params }) => {
  const u = await requireUser();
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const task = await db.collection<TaskDoc>("tasks").findOne({ _id: id });
  if (!task) throw notFound("დავალება ვერ მოიძებნა");
  const area = await getAreaOr404(db, task.areaId);
  const isAssignee = task.assigneeId?.equals(u.id);
  const manage = canManageArea(u, area);
  if (!isAssignee && !manage) throw forbidden();
  const [enriched] = await enrich(db, [task]);
  const creator = await db.collection("users").findOne({ _id: task.createdBy }, { projection: { name: 1 } });
  return ok({
    task: { ...enriched, area: { _id: area._id, name: area.name, code: area.code, address: area.address, location: area.location } },
    creator,
    canManage: manage,
    isAssignee,
  });
});

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const u = await requireUser("admin", "manager");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const tasks = db.collection<TaskDoc>("tasks");
  const task = await tasks.findOne({ _id: id });
  if (!task) throw notFound();
  await assertCanManageArea(db, u, task.areaId);
  const body = await parseBody(req, taskUpdateSchema);
  const $set: Partial<TaskDoc> = { updatedAt: new Date() };
  if (body.title !== undefined) $set.title = body.title;
  if (body.type !== undefined) $set.type = body.type;
  if (body.priority !== undefined) $set.priority = body.priority;
  if (body.dueDate !== undefined) $set.dueDate = body.dueDate;
  if (body.notes !== undefined) $set.notes = body.notes;
  if (body.assigneeId !== undefined) {
    const a = await assertCanAssign(db, u, oid(body.assigneeId));
    $set.assigneeId = a?._id ?? null;
  }
  const updated = await tasks.findOneAndUpdate({ _id: id }, { $set }, { returnDocument: "after" });
  if ($set.assigneeId && !$set.assigneeId.equals(task.assigneeId ?? undefined)) {
    await notify(db, [$set.assigneeId], { title: "ახალი დავალება", body: updated?.title, link: `/tasks/${id}` });
  }
  if ($set.dueDate) await refreshMaintenanceDates(db, { areaId: task.areaId });
  return ok({ task: updated });
});

export const DELETE = route<IdCtx>(async (_req, { params }) => {
  const u = await requireUser("admin", "manager");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const task = await db.collection<TaskDoc>("tasks").findOne({ _id: id });
  if (!task) throw notFound();
  await assertCanManageArea(db, u, task.areaId);
  await db.collection("tasks").deleteOne({ _id: id });
  await refreshMaintenanceDates(db, { areaId: task.areaId });
  return ok({ ok: true });
});
