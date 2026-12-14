import { type Filter } from "mongodb";
import { startOfDay } from "date-fns";
import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, parseBody, route } from "@/lib/api";
import { taskSchema } from "@/lib/schemas";
import { assertCanAssign, assertCanManageArea, workScope } from "@/lib/access";
import { createTask, type TaskDoc } from "@/lib/maintenance";
import { enrich, escapeRegex } from "@/lib/enrich";
import { resolveTarget } from "@/lib/targets";

export const GET = route(async (req) => {
  const u = await requireUser();
  const sp = new URL(req.url).searchParams;
  const db = await getDb();
  const scope = await workScope(db, u);
  const f: Filter<TaskDoc> = {};
  if (sp.get("mine") === "1") f.assigneeId = u.id;
  const status = sp.get("status");
  if (status === "open") f.status = { $ne: "completed" };
  else if (status) f.status = status as TaskDoc["status"];
  for (const k of ["type", "priority"] as const) {
    const v = sp.get(k);
    if (v) f[k] = v as never;
  }
  for (const k of ["areaId", "plantId", "assigneeId"] as const) {
    const v = sp.get(k);
    if (v === "none") f[k] = null as never;
    else if (oid(v)) f[k] = oid(v)!;
  }
  if (sp.get("overdue") === "1") {
    f.status = { $ne: "completed" };
    f.dueDate = { $lt: startOfDay(new Date()) };
  }
  const q = sp.get("q")?.trim();
  if (q) f.title = { $regex: escapeRegex(q), $options: "i" };
  // role scope is always AND-ed so query params can never widen access
  const filter: Filter<TaskDoc> = { $and: [scope as Filter<TaskDoc>, f] };
  const limit = Math.min(Number(sp.get("limit")) || 200, 500);
  const sort: Record<string, 1 | -1> = status === "completed" ? { completedAt: -1 } : { dueDate: 1, priority: -1 };
  const tasks = await db.collection<TaskDoc>("tasks").find(filter).sort(sort).limit(limit).toArray();
  return ok({ tasks: await enrich(db, tasks) });
});

export const POST = route(async (req) => {
  const u = await requireUser("admin", "manager");
  const body = await parseBody(req, taskSchema);
  const db = await getDb();
  const { areaId, plantId } = await resolveTarget(db, body);
  await assertCanManageArea(db, u, areaId);
  const assignee = await assertCanAssign(db, u, oid(body.assigneeId ?? null));
  const task = await createTask(db, {
    title: body.title,
    type: body.type,
    targetType: body.targetType,
    areaId,
    plantId,
    assigneeId: assignee?._id ?? null,
    createdBy: u.id,
    priority: body.priority,
    dueDate: body.dueDate,
    notes: body.notes,
  });
  return ok({ task }, { status: 201 });
});
