import { getDb } from "@/lib/db";
import { publicUser, requireUser, type UserDoc } from "@/lib/auth";
import { ok, route, unauthorized } from "@/lib/api";
import { demoModeEnabled } from "@/lib/demo";

export const GET = route(async () => {
  const u = await requireUser();
  const db = await getDb();
  const user = await db.collection<UserDoc>("users").findOne({ _id: u.id });
  if (!user || !user.active) throw unauthorized();
  const unread = await db.collection("notifications").countDocuments({ userId: u.id, read: false });
  return ok({ user: publicUser(user), unreadNotifications: unread, demoMode: demoModeEnabled() });
});
