import { ObjectId, type Filter, type Document } from "mongodb";
import { getDb, oid } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, parseBody, route } from "@/lib/api";
import { issueSchema } from "@/lib/schemas";
import { getAreaOr404, workScope } from "@/lib/access";
import { enrich } from "@/lib/enrich";
import { assertPhotosExist, resolveTarget } from "@/lib/targets";
import { areaSupervisors, notify } from "@/lib/notify";

export const GET = route(async (req) => {
  const u = await requireUser();
  const sp = new URL(req.url).searchParams;
  const db = await getDb();
  const filter: Filter<Document> = { ...(await workScope(db, u, { employeeField: "reportedBy" })) };
  const status = sp.get("status");
  if (status) filter.status = status;
  const areaId = oid(sp.get("areaId"));
  if (areaId) filter.$and = [{ areaId }];
  const plantId = oid(sp.get("plantId"));
  if (plantId) filter.plantId = plantId;
  const issues = await db.collection("issues").find(filter).sort({ status: 1, createdAt: -1 }).limit(300).toArray();
  return ok({ issues: await enrich(db, issues as never[]) });
});

/** Anyone (typically an employee in the field) can report a problem for a plant or an area */
export const POST = route(async (req) => {
  const u = await requireUser();
  const body = await parseBody(req, issueSchema);
  const db = await getDb();
  const { areaId, plantId } = await resolveTarget(db, { targetType: body.plantId ? "plant" : "area", areaId: body.areaId, plantId: body.plantId });
  const area = await getAreaOr404(db, areaId);
  const photoIds = await assertPhotosExist(db, body.photoIds ?? []);
  const issue = {
    _id: new ObjectId(),
    areaId,
    plantId,
    reportedBy: u.id,
    description: body.description,
    photoIds,
    status: "open",
    taskId: null,
    createdAt: new Date(),
  };
  await db.collection("issues").insertOne(issue);
  const targets = (await areaSupervisors(db, area.managerIds)).filter((x) => !x.equals(u.id));
  await notify(db, targets, { title: "ახალი პრობლემა", body: `${area.name}: ${body.description.slice(0, 80)}`, link: `/issues?focus=${issue._id}` });
  return ok({ issue }, { status: 201 });
});
