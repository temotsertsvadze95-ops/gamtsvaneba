import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { requireUser, type UserDoc } from "@/lib/auth";
import { badRequest, ok, parseBody, route } from "@/lib/api";

const schema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(128) });

export const POST = route(async (req) => {
  const u = await requireUser();
  const { currentPassword, newPassword } = await parseBody(req, schema);
  const db = await getDb();
  const users = db.collection<UserDoc>("users");
  const user = await users.findOne({ _id: u.id });
  if (!user?.passwordHash || !(await bcrypt.compare(currentPassword, user.passwordHash))) throw badRequest("მიმდინარე პაროლი არასწორია");
  await users.updateOne({ _id: u.id }, { $set: { passwordHash: await bcrypt.hash(newPassword, 10), updatedAt: new Date() } });
  return ok({ ok: true });
});
