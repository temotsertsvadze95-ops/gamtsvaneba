import "server-only";
import type { Db, ObjectId } from "mongodb";
import type { UserDoc } from "./auth";

export async function notify(db: Db, userIds: (ObjectId | null | undefined)[], n: { title: string; body?: string; link?: string }) {
  const unique = Array.from(new Map(userIds.filter(Boolean).map((id) => [id!.toString(), id!])).values());
  if (!unique.length) return;
  const now = new Date();
  await db.collection("notifications").insertMany(
    unique.map((userId) => ({ userId, title: n.title, body: n.body, link: n.link, read: false, createdAt: now }))
  );
}

/** Admins + managers of an area */
export async function areaSupervisors(db: Db, areaManagerIds: ObjectId[]): Promise<ObjectId[]> {
  const admins = await db.collection<UserDoc>("users").find({ role: "admin", active: true }, { projection: { _id: 1 } }).toArray();
  return [...admins.map((a) => a._id), ...areaManagerIds];
}
