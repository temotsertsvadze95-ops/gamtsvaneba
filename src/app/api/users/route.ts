import { getDb } from "@/lib/db";
import { publicUser, requireUser, type UserDoc } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import type { Filter } from "mongodb";

/** admin: everyone; manager: self + own employees + employees with no manager yet (self sign-ups); employee: forbidden */
export const GET = route(async (req) => {
  const u = await requireUser("admin", "manager");
  const sp = new URL(req.url).searchParams;
  const db = await getDb();
  const filter: Filter<UserDoc> = {};
  if (u.role === "manager") filter.$or = [{ _id: u.id }, { managerId: u.id }, { role: "employee", managerId: null }];
  const role = sp.get("role");
  if (role) filter.role = role as UserDoc["role"];
  if (sp.get("active") === "1") filter.active = true;
  const users = await db.collection<UserDoc>("users").find(filter).sort({ role: 1, name: 1 }).toArray();
  return ok({ users: users.map(publicUser) });
});
