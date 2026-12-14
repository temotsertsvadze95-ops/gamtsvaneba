import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { badRequest, notFound, ok, parseBody, route, type IdCtx } from "@/lib/api";
import { taskSchema } from "@/lib/schemas";
import { assertCanAssign, assertCanManageArea } from "@/lib/access";
import { createTask } from "@/lib/maintenance";
import type { ObjectId } from "mongodb";

/** Turn a reported issue into a task; completing the task resolves the issue. */
export const POST = route<IdCtx>(async (req, { params }) => {
  const u = await requireUser("admin", "manager");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const issue = await db.collection("issues").findOne({ _id: id });
  if (!issue) throw notFound();
  if (issue.taskId) throw badRequest("ამ პრობლემისთვის დავალება უკვე შექმნილია");
  const areaId = issue.areaId as ObjectId;
  await assertCanManageArea(db, u, areaId);
  const body = await parseBody(req, taskSchema.pick({ type: true, assigneeId: true, priority: true, dueDate: true, title: true }));
  const assignee = await assertCanAssign(db, u, oid(body.assigneeId ?? null));
  const plantId = (issue.plantId as ObjectId | null) ?? null;
  const task = await createTask(db, {
    title: body.title,
    type: body.type,
    targetType: plantId ? "plant" : "area",
    areaId,
    plantId,
    assigneeId: assignee?._id ?? null,
    createdBy: u.id,
    priority: body.priority,
    dueDate: body.dueDate,
    notes: String(issue.description),
    issueId: id,
  });
  await db.collection("issues").updateOne({ _id: id }, { $set: { taskId: task._id } });
  return ok({ task }, { status: 201 });
});
