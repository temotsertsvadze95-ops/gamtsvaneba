import { getDb } from "@/lib/db";
import { ok, route } from "@/lib/api";
import { connection } from "next/server";

export const GET = route(async () => {
  await connection();
  const db = await getDb();
  const count = await db.collection("users").estimatedDocumentCount();
  return ok({ needsSetup: count === 0 });
});
