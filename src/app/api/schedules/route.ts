import { ObjectId, type Filter } from "mongodb";
import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, parseBody, route } from "@/lib/api";
import { scheduleSchema } from "@/lib/schemas";
import { assertCanAssign, assertCanManageArea, isNewManager, workScope } from "@/lib/access";
import { createTask, type ScheduleDoc } from "@/lib/maintenance";
import { enrich } from "@/lib/enrich";
import { resolveTarget } from "@/lib/targets";

export const GET = route(async (req) => {
  const u = await requireUser("admin", "manager");
  const sp = new URL(req.url).searchParams;
  const db = await getDb();
  const filter: Filter<ScheduleDoc> = (await isNewManager(db, u)) ? {} : { ...(await workScope(db, u)) };
  const areaId = oid(sp.get("areaId"));
  if (areaId) filter.$and = [{ areaId }];
  const plantId = oid(sp.get("plantId"));
  if (plantId) filter.plantId = plantId;
  const schedules = await db.collection<ScheduleDoc>("schedules").find(filter).sort({ nextDueAt: 1 }).toArray();
  return ok({ schedules: await enrich(db, schedules) });
});

/** Creating a schedule immediately creates its first task; each completion creates the next one. */
export const POST = route(async (req) => {
  const u = await requireUser("admin", "manager");
  const body = await parseBody(req, scheduleSchema);
  const db = await getDb();
  const { areaId, plantId } = await resolveTarget(db, body);
  await assertCanManageArea(db, u, areaId);
  const assignee = await assertCanAssign(db, u, oid(body.assigneeId ?? null));
  const schedule: ScheduleDoc = {
    _id: new ObjectId(),
    targetType: body.targetType,
    areaId,
    plantId,
    taskType: body.taskType,
    intervalDays: body.intervalDays,
    assigneeId: assignee?._id ?? null,
    priority: body.priority,
    nextDueAt: body.firstDueAt,
    active: true,
    notes: body.notes,
    createdBy: u.id,
    createdAt: new Date(),
  };
  await db.collection<ScheduleDoc>("schedules").insertOne(schedule);
  await createTask(db, {
    type: schedule.taskType,
    targetType: schedule.targetType,
    areaId,
    plantId,
    assigneeId: schedule.assigneeId,
    createdBy: u.id,
    priority: schedule.priority,
    dueDate: schedule.nextDueAt,
    notes: schedule.notes,
    scheduleId: schedule._id,
  });
  return ok({ schedule }, { status: 201 });
});
