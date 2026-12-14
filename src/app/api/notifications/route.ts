import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";

export const GET = route(async () => {
  const u = await requireUser();
  const db = await getDb();
  const [notifications, unread] = await Promise.all([
    db.collection("notifications").find({ userId: u.id }).sort({ createdAt: -1 }).limit(100).toArray(),
    db.collection("notifications").countDocuments({ userId: u.id, read: false }),
  ]);
  return ok({ notifications, unread });
});
