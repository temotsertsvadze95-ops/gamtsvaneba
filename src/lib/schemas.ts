import { z } from "zod";
import { AREA_TYPES, HEALTH_STATUSES, PLANT_KINDS, PRIORITIES, TARGET_TYPES, TASK_TYPES } from "./constants";

export const zId = z.string().regex(/^[a-f\d]{24}$/i, "არასწორი ID");
/** undefined = "not provided" (kept), "" / null = clear */
export const zOptId = z
  .union([zId, z.literal(""), z.null()])
  .optional()
  .transform((v) => (v === undefined ? undefined : v || null));
const zGeo = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).nullish();
const days = z.number().int().min(1).max(3650).nullish();

export const speciesSchema = z.object({
  name: z.string().trim().min(1).max(100),
  latinName: z.string().trim().max(100).optional(),
  kind: z.enum(PLANT_KINDS),
  wateringDays: days,
  sprayingDays: days,
  fertilizingDays: days,
  pruningDays: days,
  inspectionDays: days,
  notes: z.string().max(1000).optional(),
});

export const areaSchema = z.object({
  name: z.string().trim().min(2).max(150),
  type: z.enum(AREA_TYPES),
  address: z.string().trim().max(300).default(""),
  location: zGeo,
  description: z.string().max(2000).optional(),
  sizeSqm: z.number().min(0).nullish(),
  managerIds: z.array(zId).optional(),
});

export const plantSchema = z.object({
  areaId: zId,
  speciesId: zId,
  plantedAt: z.coerce.date().nullish(),
  health: z.enum(HEALTH_STATUSES).default("healthy"),
  location: zGeo,
  notes: z.string().max(2000).optional(),
});

export const healthLogSchema = z.object({
  status: z.enum(HEALTH_STATUSES),
  note: z.string().max(1000).optional(),
  photoId: zOptId,
});

export const taskSchema = z.object({
  title: z.string().trim().max(200).optional(),
  type: z.enum(TASK_TYPES),
  targetType: z.enum(TARGET_TYPES),
  areaId: zId.optional(),
  plantId: zOptId,
  assigneeId: zOptId,
  priority: z.enum(PRIORITIES).default("medium"),
  dueDate: z.coerce.date(),
  notes: z.string().max(2000).optional(),
});

export const taskUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  type: z.enum(TASK_TYPES).optional(),
  assigneeId: zOptId,
  priority: z.enum(PRIORITIES).optional(),
  dueDate: z.coerce.date().optional(),
  notes: z.string().max(2000).optional(),
});

export const taskStatusSchema = z.object({
  status: z.enum(["pending", "in_progress", "completed"]),
  note: z.string().max(2000).optional(),
  photoIds: z.array(zId).max(10).optional(),
  plantHealth: z.enum(HEALTH_STATUSES).optional(),
});

export const scheduleSchema = z.object({
  targetType: z.enum(TARGET_TYPES),
  areaId: zId.optional(),
  plantId: zOptId,
  taskType: z.enum(TASK_TYPES),
  intervalDays: z.number().int().min(1).max(3650),
  assigneeId: zOptId,
  priority: z.enum(PRIORITIES).default("medium"),
  firstDueAt: z.coerce.date(),
  notes: z.string().max(1000).optional(),
});

export const scheduleUpdateSchema = z.object({
  intervalDays: z.number().int().min(1).max(3650).optional(),
  assigneeId: zOptId,
  priority: z.enum(PRIORITIES).optional(),
  active: z.boolean().optional(),
  notes: z.string().max(1000).optional(),
});

export const issueSchema = z.object({
  areaId: zId.optional(),
  plantId: zOptId,
  description: z.string().trim().min(3).max(2000),
  photoIds: z.array(zId).max(5).optional(),
});
