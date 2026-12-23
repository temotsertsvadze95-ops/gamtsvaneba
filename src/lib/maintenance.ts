import "server-only";
import { ObjectId, type Db } from "mongodb";
import { addDays } from "date-fns";
import type { Priority, TargetType, TaskStatus, TaskType } from "./constants";
import { TASK_TYPE_LABELS } from "./constants";
import { notify } from "./notify";

export interface TaskDoc {
  _id: ObjectId;
  title: string;
  type: TaskType;
  targetType: TargetType;
  areaId: ObjectId;
  plantId?: ObjectId | null;
  assigneeId?: ObjectId | null;
  createdBy: ObjectId;
  priority: Priority;
  dueDate: Date;
  status: TaskStatus;
  notes?: string;
  scheduleId?: ObjectId | null;
  issueId?: ObjectId | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
  completionNote?: string;
  photoIds: ObjectId[];
  /** copied to a new sign-up so their home page isn't empty; never used as a copy source */
  sample?: boolean;
  createdAt: Date;
  updatedAt?: Date;
}

export interface ScheduleDoc {
  _id: ObjectId;
  targetType: TargetType;
  areaId: ObjectId;
  plantId?: ObjectId | null;
  taskType: TaskType;
  intervalDays: number;
  assigneeId?: ObjectId | null;
  priority: Priority;
  nextDueAt: Date;
  active: boolean;
  notes?: string;
  createdBy: ObjectId;
  createdAt: Date;
}

export interface PlantDoc {
  _id: ObjectId;
  tagId: string;
  areaId: ObjectId;
  speciesId: ObjectId;
  plantedAt?: Date | null;
  health: string;
  location?: { lat: number; lng: number } | null;
  notes?: string;
  lastMaintenanceAt?: Date | null;
  nextMaintenanceAt?: Date | null;
  createdBy?: ObjectId;
  createdAt: Date;
  updatedAt?: Date;
}

type NewTask = Omit<TaskDoc, "_id" | "createdAt" | "status" | "photoIds" | "title"> & { title?: string };

export async function createTask(db: Db, input: NewTask): Promise<TaskDoc> {
  let title = input.title?.trim();
  if (!title) {
    let target = "";
    if (input.plantId) {
      const p = await db.collection<PlantDoc>("plants").findOne({ _id: input.plantId }, { projection: { tagId: 1 } });
      target = p?.tagId ?? "";
    } else {
      const a = await db.collection("areas").findOne({ _id: input.areaId }, { projection: { name: 1 } });
      target = (a?.name as string) ?? "";
    }
    title = `${TASK_TYPE_LABELS[input.type]} — ${target}`;
  }
  const doc: TaskDoc = {
    _id: new ObjectId(),
    ...input,
    title,
    plantId: input.plantId ?? null,
    assigneeId: input.assigneeId ?? null,
    scheduleId: input.scheduleId ?? null,
    issueId: input.issueId ?? null,
    status: "pending",
    photoIds: [],
    createdAt: new Date(),
  };
  await db.collection<TaskDoc>("tasks").insertOne(doc);
  if (doc.assigneeId && !doc.assigneeId.equals(doc.createdBy)) {
    await notify(db, [doc.assigneeId], {
      title: "ახალი დავალება",
      body: doc.title,
      link: `/tasks/${doc._id}`,
    });
  }
  await refreshMaintenanceDates(db, { areaId: doc.areaId });
  return doc;
}

/**
 * Recompute plants' nextMaintenanceAt = earliest open task targeting the plant or its whole area.
 */
export async function refreshMaintenanceDates(db: Db, scope: { areaId: ObjectId }) {
  const openTasks = await db
    .collection<TaskDoc>("tasks")
    .find({ areaId: scope.areaId, status: { $ne: "completed" } }, { projection: { plantId: 1, targetType: 1, dueDate: 1 } })
    .toArray();
  let areaMin: Date | null = null;
  const plantMin = new Map<string, Date>();
  for (const t of openTasks) {
    if (t.targetType === "area" || !t.plantId) {
      if (!areaMin || t.dueDate < areaMin) areaMin = t.dueDate;
    } else {
      const k = t.plantId.toString();
      const cur = plantMin.get(k);
      if (!cur || t.dueDate < cur) plantMin.set(k, t.dueDate);
    }
  }
  const plants = await db.collection<PlantDoc>("plants").find({ areaId: scope.areaId }, { projection: { _id: 1 } }).toArray();
  if (!plants.length) return;
  await db.collection<PlantDoc>("plants").bulkWrite(
    plants.map((p) => {
      const own = plantMin.get(p._id.toString()) ?? null;
      let next: Date | null = own;
      if (areaMin && (!next || areaMin < next)) next = areaMin;
      return { updateOne: { filter: { _id: p._id }, update: { $set: { nextMaintenanceAt: next } } } };
    }),
    { ordered: false }
  );
}

/** Side effects after a task is completed: maintenance dates, replacement handling, recurrence. */
export async function onTaskCompleted(db: Db, task: TaskDoc, userId: ObjectId) {
  const now = task.completedAt ?? new Date();
  const plants = db.collection<PlantDoc>("plants");

  if (task.targetType === "plant" && task.plantId) {
    await plants.updateOne({ _id: task.plantId }, { $set: { lastMaintenanceAt: now } });
    if (task.type === "replacement") {
      const plant = await plants.findOne({ _id: task.plantId });
      if (plant) {
        await plants.updateOne({ _id: plant._id }, { $set: { health: "newly_planted", plantedAt: now, updatedAt: now } });
        await db.collection("healthLogs").insertOne({
          plantId: plant._id,
          status: "newly_planted",
          previousStatus: plant.health,
          note: "ჩანაცვლებულია დავალების ფარგლებში",
          photoId: task.photoIds[0] ?? null,
          userId,
          taskId: task._id,
          createdAt: now,
        });
      }
    }
  } else {
    await plants.updateMany({ areaId: task.areaId }, { $set: { lastMaintenanceAt: now } });
  }

  // Close linked issue
  if (task.issueId) {
    await db.collection("issues").updateOne(
      { _id: task.issueId, status: "open" },
      { $set: { status: "resolved", resolvedAt: now, resolvedBy: userId } }
    );
  }

  // Recurrence: schedule the next occurrence
  if (task.scheduleId) {
    const schedules = db.collection<ScheduleDoc>("schedules");
    const schedule = await schedules.findOne({ _id: task.scheduleId });
    if (schedule && schedule.active) {
      const nextDueAt = addDays(now, schedule.intervalDays);
      await schedules.updateOne({ _id: schedule._id }, { $set: { nextDueAt } });
      const hasOpen = await db.collection<TaskDoc>("tasks").countDocuments({ scheduleId: schedule._id, status: { $ne: "completed" } });
      if (!hasOpen) {
        await createTask(db, {
          type: schedule.taskType,
          targetType: schedule.targetType,
          areaId: schedule.areaId,
          plantId: schedule.plantId ?? null,
          assigneeId: schedule.assigneeId ?? null,
          createdBy: schedule.createdBy,
          priority: schedule.priority,
          dueDate: nextDueAt,
          notes: schedule.notes,
          scheduleId: schedule._id,
        });
        return; // createTask already refreshed dates
      }
    }
  }
  await refreshMaintenanceDates(db, { areaId: task.areaId });
}

/** Give a self-registered employee copies of a few open and recently completed tasks */
export async function copySampleTasks(db: Db, assigneeId: ObjectId) {
  const tasks = db.collection<TaskDoc>("tasks");
  const notSample = { sample: { $ne: true } };
  const [open, done] = await Promise.all([
    // a random pick, so each new employee practises on different plants instead of everyone cloning the same five
    tasks.aggregate<TaskDoc>([{ $match: { ...notSample, status: { $ne: "completed" } } }, { $sample: { size: 5 } }]).toArray(),
    tasks.aggregate<TaskDoc>([{ $match: { ...notSample, status: "completed" } }, { $sample: { size: 5 } }]).toArray(),
  ]);
  const now = new Date();
  const copies = [...open, ...done].map((t) => ({ ...t, _id: new ObjectId(), assigneeId, scheduleId: null, issueId: null, sample: true, createdAt: now }));
  if (copies.length) await tasks.insertMany(copies);
}
