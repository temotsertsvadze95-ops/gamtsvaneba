import { z } from "zod";
import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { notFound, ok, parseBody, route, type IdCtx } from "@/lib/api";
import { assertCanManageArea } from "@/lib/access";
import { notify } from "@/lib/notify";
import type { ObjectId } from "mongodb";

const schema = z.object({ status: z.enum(["open", "resolved"]), resolutionNote: z.string().max(1000).optional() });

export const PATCH = route<IdCtx>(async (req, { params }) => {
  const u = await requireUser("admin", "manager");
  const id = oid((await params).id);
  if (!id) throw notFound();
  const db = await getDb();
  const issue = await db.collection("issues").findOne({ _id: id });
  if (!issue) throw notFound();
  await assertCanManageArea(db, u, issue.areaId as ObjectId);
  const body = await parseBody(req, schema);
  const resolved = body.status === "resolved";
  const updated = await db.collection("issues").findOneAndUpdate(
    { _id: id },
    { $set: { status: body.status, resolutionNote: body.resolutionNote, resolvedAt: resolved ? new Date() : null, resolvedBy: resolved ? u.id : null } },
    { returnDocument: "after" }
  );
  if (resolved && !(issue.reportedBy as ObjectId).equals(u.id)) {
    await notify(db, [issue.reportedBy as ObjectId], { title: "პრობლემა მოგვარდა", body: String(issue.description).slice(0, 80), link: "/issues" });
  }
  return ok({ issue: updated });
});
