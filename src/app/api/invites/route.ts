import { randomBytes } from "crypto";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { zOptId } from "@/lib/schemas";
import { addDays } from "date-fns";
import { getDb, oid } from "@/lib/db";
import { requireUser, type UserDoc } from "@/lib/auth";
import { badRequest, ok, parseBody, route } from "@/lib/api";
import { ROLES } from "@/lib/constants";

export const GET = route(async () => {
  await requireUser("admin");
  const db = await getDb();
  const invites = await db.collection("invites").find({ usedAt: null }).sort({ createdAt: -1 }).toArray();
  return ok({ invites });
});

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().max(100).optional(),
  role: z.enum(ROLES),
  managerId: zOptId,
});

export const POST = route(async (req) => {
  const admin = await requireUser("admin");
  const body = await parseBody(req, schema);
  const db = await getDb();
  if (await db.collection<UserDoc>("users").findOne({ email: body.email })) throw badRequest("ამ ელ-ფოსტით მომხმარებელი უკვე არსებობს");
  const managerId = body.role === "employee" ? oid(body.managerId) : null;
  // replace any older pending invite for the same email
  await db.collection("invites").deleteMany({ email: body.email, usedAt: null });
  const invite = {
    _id: new ObjectId(),
    email: body.email,
    name: body.name,
    role: body.role,
    managerId,
    token: randomBytes(24).toString("base64url"),
    expiresAt: addDays(new Date(), 7),
    usedAt: null,
    createdBy: admin.id,
    createdAt: new Date(),
  };
  await db.collection("invites").insertOne(invite);
  return ok({ invite }, { status: 201 });
});
