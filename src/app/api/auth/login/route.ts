import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { issueSession, publicUser, type UserDoc } from "@/lib/auth";
import { ok, parseBody, route, unauthorized } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

export const POST = route(async (req) => {
  rateLimit(req, "login");
  const { email, password } = await parseBody(req, schema);
  const db = await getDb();
  const user = await db.collection<UserDoc>("users").findOne({ email });
  const valid = user?.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !valid) throw unauthorized("ელ-ფოსტა ან პაროლი არასწორია");
  if (!user.active) throw unauthorized("ანგარიში დეაქტივირებულია");
  await issueSession(user);
  return ok({ user: publicUser(user) });
});
