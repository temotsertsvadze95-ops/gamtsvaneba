import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { issueSession, publicUser, type UserDoc } from "@/lib/auth";
import { badRequest, ok, parseBody, route } from "@/lib/api";
import type { Role } from "@/lib/constants";
import { copySampleTasks } from "@/lib/maintenance";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "პაროლი მინიმუმ 8 სიმბოლო").max(128),
  phone: z.string().trim().max(30).optional(),
  inviteToken: z.string().optional(),
});

interface InviteDoc {
  _id: ObjectId;
  token: string;
  email: string;
  role: Role;
  managerId?: ObjectId | null;
  expiresAt: Date;
  usedAt?: Date | null;
}

/**
 * Sign-up is open:
 *  1. No users exist yet → the first account becomes the organization admin.
 *  2. A valid, unused invite token created by an admin → the invite's role.
 *  3. Anyone else → employee; an admin can change the role later. They start with
 *     copies of a few open and completed tasks so their home page shows real work.
 */
export const POST = route(async (req) => {
  const body = await parseBody(req, schema);
  const db = await getDb();
  const users = db.collection<UserDoc>("users");

  let role: Role = "admin";
  let managerId: ObjectId | null = null;
  let invite: InviteDoc | null = null;

  const userCount = await users.estimatedDocumentCount();
  if (userCount > 0 && !body.inviteToken) {
    role = "employee";
  } else if (userCount > 0) {
    invite = await db.collection<InviteDoc>("invites").findOne({ token: body.inviteToken });
    if (!invite || invite.usedAt || invite.expiresAt < new Date()) throw badRequest("მოწვევა არავალიდურია ან ვადაგასულია");
    if (invite.email !== body.email) throw badRequest("ელ-ფოსტა არ ემთხვევა მოწვევას");
    role = invite.role;
    managerId = invite.managerId ?? null;
  }

  const user: UserDoc = {
    _id: new ObjectId(),
    name: body.name,
    email: body.email,
    phone: body.phone,
    passwordHash: await bcrypt.hash(body.password, 10),
    role,
    managerId,
    active: true,
    createdAt: new Date(),
  };
  await users.insertOne(user);
  if (invite) await db.collection<InviteDoc>("invites").updateOne({ _id: invite._id }, { $set: { usedAt: new Date() } });
  if (role === "employee" && !invite) await copySampleTasks(db, user._id);
  await issueSession(user);
  return ok({ user: publicUser(user) }, { status: 201 });
});
