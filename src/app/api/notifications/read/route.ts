import { z } from "zod";
import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, parseBody, route } from "@/lib/api";
import { zId } from "@/lib/schemas";

const schema = z.object({ ids: z.array(zId).optional() });

/** Mark given notifications (or all if no ids) as read */
export const POST = route(async (req) => {
  const u = await requireUser();
  const { ids } = await parseBody(req, schema);
  const db = await getDb();
  const filter = ids?.length ? { userId: u.id, _id: { $in: ids.map((i) => oid(i)!) } } : { userId: u.id, read: false };
  await db.collection("notifications").updateMany(filter, { $set: { read: true } });
  return ok({ ok: true });
});
