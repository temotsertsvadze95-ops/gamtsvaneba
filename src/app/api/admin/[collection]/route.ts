import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { badRequest, ok, parseBody, route } from "@/lib/api";
import { adminCollection, buildFilter, checkField, fieldsOf, fromClient, toClient } from "@/lib/admin";
import { dateFieldOf, type AdminFilter } from "@/lib/admin-collections";
import { z } from "zod";

type Ctx = { params: Promise<{ collection: string }> };
const PAGE = 25;

/** List documents: ?q=search&filters=[{field,op,value}]&sort=field&dir=1|-1&page=0 */
export const GET = route<Ctx>(async (req, { params }) => {
  await requireUser("admin");
  const c = adminCollection(decodeURIComponent((await params).collection));
  const sp = new URL(req.url).searchParams;
  let filters: AdminFilter[] = [];
  try {
    filters = sp.get("filters") ? z.array(z.object({ field: z.string(), op: z.string(), value: z.string() })).parse(JSON.parse(sp.get("filters")!)) as AdminFilter[] : [];
  } catch {
    throw badRequest("არასწორი ფილტრი");
  }
  const col = (await getDb()).collection(c);

  // field names come from a sample, so the table and filters adapt to whatever the collection holds
  const sample = await col.find({}).sort({ _id: -1 }).limit(50).toArray();
  const fields = fieldsOf(c, sample);
  const searchFields = fields.filter((f) => f !== "_id" && sample.some((d) => typeof d[f] === "string"));

  const filter = buildFilter(c, sp.get("q") ?? "", filters, searchFields);
  const dateField = dateFieldOf(c);
  const sortField = sp.get("sort") ? checkField(c, sp.get("sort")!) : dateField && fields.includes(dateField) ? dateField : "_id";
  const dir = sp.get("dir") === "1" ? 1 : -1;
  const page = Math.max(0, Number(sp.get("page")) || 0);

  const [docs, total] = await Promise.all([
    col.find(filter).sort({ [sortField]: dir }).skip(page * PAGE).limit(PAGE).toArray(),
    col.countDocuments(filter),
  ]);
  return ok({ docs: docs.map((d) => toClient(c, d)), total, page, pageSize: PAGE, fields, sort: sortField, dir });
});

/** Create a document from Extended JSON */
export const POST = route<Ctx>(async (req, { params }) => {
  await requireUser("admin");
  const c = adminCollection(decodeURIComponent((await params).collection));
  const { doc } = await parseBody(req, z.object({ doc: z.unknown() }));
  const d = fromClient(c, doc);
  await (await getDb()).collection(c).insertOne(d);
  return ok({ doc: toClient(c, d) }, { status: 201 });
});
