import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { issueSession, publicUser } from "@/lib/auth";
import { ok, parseBody, route } from "@/lib/api";
import { registerUser } from "@/lib/signup";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "პაროლი მინიმუმ 8 სიმბოლო").max(128),
  phone: z.string().trim().max(30).optional(),
  inviteToken: z.string().optional(),
});

/** Password sign-up; role rules live in registerUser. */
export const POST = route(async (req) => {
  rateLimit(req, "signup");
  const body = await parseBody(req, schema);
  const db = await getDb();
  const user = await registerUser(
    db,
    { name: body.name, email: body.email, phone: body.phone, passwordHash: await bcrypt.hash(body.password, 10) },
    body.inviteToken
  );
  await issueSession(user);
  return ok({ user: publicUser(user) }, { status: 201 });
});
