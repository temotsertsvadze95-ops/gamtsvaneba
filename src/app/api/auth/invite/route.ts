import { getDb } from "@/lib/db";
import { badRequest, ok, route } from "@/lib/api";
import { ROLE_LABELS, type Role } from "@/lib/constants";

export const GET = route(async (req) => {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) throw badRequest();
  const db = await getDb();
  const invite = await db.collection("invites").findOne({ token });
  if (!invite || invite.usedAt || invite.expiresAt < new Date()) throw badRequest("მოწვევა არავალიდურია ან ვადაგასულია");
  return ok({ email: invite.email, name: invite.name ?? "", role: invite.role, roleLabel: ROLE_LABELS[invite.role as Role] });
});
