import { z } from "zod";
import { zOptId } from "@/lib/schemas";
import { getDb, oid } from "@/lib/db";
import { publicUser, requireUser, type UserDoc } from "@/lib/auth";
import { badRequest, notFound, ok, parseBody, route, type IdCtx } from "@/lib/api";
import { ROLES } from "@/lib/constants";

const schema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  role: z.enum(ROLES).optional(),
  managerId: zOptId,
  active: z.boolean().optional(),
});

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const admin = await requireUser("admin");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const body = await parseBody(req, schema);
  if (id.equals(admin.id) && (body.active === false || (body.role && body.role !== "admin")))
    throw badRequest("საკუთარი ანგარიშის დეაქტივაცია ან როლის შეცვლა შეუძლებელია");
  const db = await getDb();
  const users = db.collection<UserDoc>("users");
  const $set: Partial<UserDoc> = { updatedAt: new Date() };
  if (body.name !== undefined) $set.name = body.name;
  if (body.phone !== undefined) $set.phone = body.phone;
  if (body.role !== undefined) $set.role = body.role;
  if (body.active !== undefined) $set.active = body.active;
  if (body.managerId !== undefined) {
    const m = oid(body.managerId);
    if (m) {
      const mgr = await users.findOne({ _id: m, role: "manager" });
      if (!mgr) throw badRequest("მენეჯერი ვერ მოიძებნა");
    }
    $set.managerId = m;
  }
  const res = await users.findOneAndUpdate({ _id: id }, { $set }, { returnDocument: "after" });
  if (!res) throw notFound();
  // Revoke refresh sessions so role/active changes take effect within one access-token lifetime
  if (body.active === false || body.role !== undefined) await db.collection("sessions").deleteMany({ userId: id });
  return ok({ user: publicUser(res) });
});
