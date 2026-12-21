import { startOfDay, endOfDay, subDays } from "date-fns";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import { managedAreaIds, workScope } from "@/lib/access";
import { enrich } from "@/lib/enrich";
import type { TaskDoc } from "@/lib/maintenance";

export const GET = route(async () => {
  const u = await requireUser();
  const db = await getDb();
  const now = new Date();
  const today0 = startOfDay(now);
  const today1 = endOfDay(now);
  const tasks = db.collection<TaskDoc>("tasks");

  if (u.role === "employee") {
    const base = { assigneeId: u.id };
    const [overdue, today, upcoming, completedWeek, recentRaw, upcomingRaw] = await Promise.all([
      tasks.countDocuments({ ...base, status: { $ne: "completed" }, dueDate: { $lt: today0 } }),
      tasks.countDocuments({ ...base, status: { $ne: "completed" }, dueDate: { $gte: today0, $lte: today1 } }),
      tasks.countDocuments({ ...base, status: { $ne: "completed" }, dueDate: { $gt: today1 } }),
      tasks.countDocuments({ ...base, status: "completed", completedAt: { $gte: subDays(now, 7) } }),
      tasks.find({ ...base, status: "completed" }).sort({ completedAt: -1 }).limit(6).toArray(),
      tasks.find({ ...base, status: { $ne: "completed" } }).sort({ dueDate: 1 }).limit(8).toArray(),
    ]);
    return ok({
      role: u.role,
      tasks: { overdue, today, upcoming, completedWeek },
      recentCompleted: await enrich(db, recentRaw),
      upcoming: await enrich(db, upcomingRaw),
    });
  }

  const areaIds = await managedAreaIds(db, u);
  const areaFilter = areaIds ? { areaId: { $in: areaIds } } : {};
  const scope = await workScope(db, u);
  const [areaCount, healthAgg, pending, inProgress, overdue, completedWeek, openIssues, byType, recentRaw, upcomingRaw] = await Promise.all([
    areaIds ? Promise.resolve(areaIds.length) : db.collection("areas").countDocuments(),
    db.collection("plants").aggregate<{ _id: string; n: number }>([{ $match: areaFilter }, { $group: { _id: "$health", n: { $sum: 1 } } }]).toArray(),
    tasks.countDocuments({ ...scope, status: "pending" }),
    tasks.countDocuments({ ...scope, status: "in_progress" }),
    tasks.countDocuments({ ...scope, status: { $ne: "completed" }, dueDate: { $lt: today0 } }),
    tasks.countDocuments({ ...scope, status: "completed", completedAt: { $gte: subDays(now, 7) } }),
    db.collection("issues").countDocuments({ ...scope, status: "open" }),
    tasks.aggregate<{ _id: string; n: number }>([{ $match: { ...scope, status: { $ne: "completed" } } }, { $group: { _id: "$type", n: { $sum: 1 } } }]).toArray(),
    tasks.find({ ...scope, status: "completed" }).sort({ completedAt: -1 }).limit(6).toArray(),
    tasks.find({ ...scope, status: { $ne: "completed" } }).sort({ dueDate: 1 }).limit(8).toArray(),
  ]);
  const health = Object.fromEntries(healthAgg.map((h) => [h._id, h.n]));
  const plantCount = healthAgg.reduce((s, h) => s + h.n, 0);
  return ok({
    role: u.role,
    areaCount,
    plantCount,
    health,
    tasks: { pending, inProgress, overdue, completedWeek },
    openIssues,
    openByType: Object.fromEntries(byType.map((b) => [b._id, b.n])),
    recentCompleted: await enrich(db, recentRaw),
    upcoming: await enrich(db, upcomingRaw),
  });
});
