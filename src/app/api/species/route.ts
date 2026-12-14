import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, parseBody, route } from "@/lib/api";
import { speciesSchema } from "@/lib/schemas";


export const GET = route(async () => {
  await requireUser();
  const db = await getDb();
  const species = await db.collection("species").find().sort({ name: 1 }).toArray();
  return ok({ species });
});

export const POST = route(async (req) => {
  await requireUser("admin");
  const body = await parseBody(req, speciesSchema);
  const db = await getDb();
  const doc = { _id: new ObjectId(), ...body, createdAt: new Date() };
  await db.collection("species").insertOne(doc);
  return ok({ species: doc }, { status: 201 });
});
