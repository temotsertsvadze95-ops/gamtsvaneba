import "server-only";
import { ObjectId, type Db } from "mongodb";
import { badRequest } from "./api";
import type { UserDoc } from "./auth";
import type { Role } from "./constants";
import { copySampleTasks } from "./maintenance";

interface InviteDoc {
  _id: ObjectId;
  token: string;
  email: string;
  role: Role;
  managerId?: ObjectId | null;
  expiresAt: Date;
  usedAt?: Date | null;
}

type NewUser = Pick<UserDoc, "name" | "email" | "phone" | "passwordHash" | "providers">;

/**
 * Creates an account, shared by password and Google sign-up:
 *  1. No users exist yet → the first account becomes the organization admin.
 *  2. A valid, unused invite token created by an admin → the invite's role.
 *  3. Anyone else → employee; an admin can change the role later. They start with
 *     copies of a few open and completed tasks so their home page shows real work.
 */
export async function registerUser(db: Db, fields: NewUser, inviteToken?: string): Promise<UserDoc> {
  const users = db.collection<UserDoc>("users");
  let role: Role = "admin";
  let managerId: ObjectId | null = null;
  let invite: InviteDoc | null = null;

  const userCount = await users.estimatedDocumentCount();
  if (userCount > 0 && !inviteToken) {
    role = "employee";
  } else if (userCount > 0) {
    invite = await db.collection<InviteDoc>("invites").findOne({ token: inviteToken });
    if (!invite || invite.usedAt || invite.expiresAt < new Date()) throw badRequest("მოწვევა არავალიდურია ან ვადაგასულია");
    if (invite.email !== fields.email) throw badRequest("ელ-ფოსტა არ ემთხვევა მოწვევას");
    role = invite.role;
    managerId = invite.managerId ?? null;
  }

  const user: UserDoc = { _id: new ObjectId(), ...fields, role, managerId, active: true, createdAt: new Date() };
  await users.insertOne(user);
  if (invite) await db.collection<InviteDoc>("invites").updateOne({ _id: invite._id }, { $set: { usedAt: new Date() } });
  if (role === "employee" && !invite) await copySampleTasks(db, user._id);
  return user;
}
