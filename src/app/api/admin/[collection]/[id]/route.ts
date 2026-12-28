import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { badRequest, forbidden, notFound, ok, parseBody, route } from "@/lib/api";
import { adminCollection, fromClient, hiddenFields, idCandidates, toClient } from "@/lib/admin";
import { z } from "zod";

type Ctx = { params: Promise<{ collection: string; id: string }> };
type Doc = Record<string, unknown>;

async function load(ctx: Ctx) {
  const p = await ctx.params;
  const c = adminCollection(decodeURIComponent(p.collection));
  const col = (await getDb()).collection<Doc>(c);
  const id = decodeURIComponent(p.id);
  for (const cand of idCandidates(id)) {
    const doc = await col.findOne({ _id: cand } as never);
    if (doc) return { c, col, doc };
  }
  throw notFound();
}

const isSelf = (c: string, doc: Doc, userId: string) => c === "users" && String(doc._id) === userId;

export const GET = route<Ctx>(async (_req, ctx) => {
  await requireUser("admin");
  const { c, doc } = await load(ctx);
  return ok({ doc: toClient(c, doc) });
});

/** Replace a document's fields with the given Extended JSON (`_id` and hidden fields are kept). */
export const PUT = route<Ctx>(async (req, ctx) => {
  const u = await requireUser("admin");
  const { c, col, doc } = await load(ctx);
  const { doc: input } = await parseBody(req, z.object({ doc: z.unknown() }));
  const next = fromClient(c, input);
  delete next._id;
  // an admin who demotes or deactivates themself locks themself out of this panel
  if (isSelf(c, doc, u.idStr) && (next.role !== "admin" || next.active === false)) throw forbidden("საკუთარ როლს ან სტატუსს ვერ შეცვლით");
  const keep = new Set(["_id", ...hiddenFields(c)]);
  const unset = Object.fromEntries(Object.keys(doc).filter((k) => !keep.has(k) && !(k in next)).map((k) => [k, "" as const]));
  if (!Object.keys(next).length && !Object.keys(unset).length) throw badRequest("ცვლილება არ არის");
  await col.updateOne({ _id: doc._id }, {
    ...(Object.keys(next).length ? { $set: next } : {}),
    ...(Object.keys(unset).length ? { $unset: unset } : {}),
  });
  const updated = await col.findOne({ _id: doc._id });
  return ok({ doc: toClient(c, updated!) });
});

export const DELETE = route<Ctx>(async (_req, ctx) => {
  const u = await requireUser("admin");
  const { c, col, doc } = await load(ctx);
  if (isSelf(c, doc, u.idStr)) throw forbidden("საკუთარ ანგარიშს ვერ წაშლით");
  await col.deleteOne({ _id: doc._id });
  return ok({ ok: true });
});
