import "server-only";
import { BSON, ObjectId } from "mongodb";
import { badRequest, notFound } from "./api";
import { ADMIN_COLLECTIONS, FILTER_OPS, type AdminFilter } from "./admin-collections";

type Doc = Record<string, unknown>;

/** Fields never sent to the browser, filtered on, or overwritten from the admin panel. */
const HIDDEN: Record<string, string[]> = { users: ["passwordHash"] };
export const hiddenFields = (c: string) => HIDDEN[c] ?? [];

export function adminCollection(name: string) {
  if (!Object.hasOwn(ADMIN_COLLECTIONS, name)) throw notFound("კოლექცია ვერ მოიძებნა");
  return name;
}

const FIELD = /^[A-Za-z_][\w]*(\.[\w]+)*$/;
export function checkField(c: string, field: string) {
  if (!FIELD.test(field) || hiddenFields(c).includes(field.split(".")[0])) throw badRequest(`არასწორი ველი: ${field}`);
  return field;
}

/** Ids are ObjectIds for most collections, plain strings for counters and sessions. */
export function idCandidates(id: string): unknown[] {
  return ObjectId.isValid(id) && /^[a-f\d]{24}$/i.test(id) ? [new ObjectId(id), id] : [id];
}

/** Document → JSON-safe Extended JSON ({$oid}, {$date}), hidden fields removed. */
export function toClient(c: string, doc: Doc) {
  const copy = { ...doc };
  for (const f of hiddenFields(c)) delete copy[f];
  return BSON.EJSON.serialize(copy, { relaxed: true }) as Doc;
}

/** Extended JSON from the browser → document with real ObjectIds/Dates, hidden fields dropped. */
export function fromClient(c: string, input: unknown): Doc {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw badRequest("დოკუმენტი უნდა იყოს JSON ობიექტი");
  let doc: Doc;
  try {
    doc = BSON.EJSON.deserialize(input as Doc, { relaxed: true }) as Doc;
  } catch (e) {
    throw badRequest(`არასწორი Extended JSON: ${(e as Error).message}`);
  }
  for (const k of Object.keys(doc)) if (k.startsWith("$")) throw badRequest(`ველი "${k}" არ შეიძლება იწყებოდეს $-ით`);
  for (const f of hiddenFields(c)) delete doc[f];
  return doc;
}

/** Typed guesses for a filter value typed as text: "true" → true, "12" → 12 or "12", hex → ObjectId or string. */
function candidates(raw: string): unknown[] {
  const v = raw.trim();
  const out: unknown[] = [v];
  if (v === "true" || v === "false") out.unshift(v === "true");
  if (v === "null") out.unshift(null);
  if (v !== "" && !Number.isNaN(Number(v))) out.unshift(Number(v));
  if (/^[a-f\d]{24}$/i.test(v)) out.unshift(new ObjectId(v));
  return out;
}
const ordered = (raw: string): unknown => {
  const v = raw.trim();
  if (v !== "" && !Number.isNaN(Number(v))) return Number(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(v) && !Number.isNaN(Date.parse(v))) return new Date(v);
  return v;
};
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function buildFilter(c: string, q: string, filters: AdminFilter[], searchFields: string[]): Doc {
  const and: Doc[] = [];
  for (const f of filters) {
    const field = checkField(c, f.field);
    if (!Object.hasOwn(FILTER_OPS, f.op)) throw badRequest(`არასწორი ოპერატორი: ${f.op}`);
    if (f.op === "exists") and.push({ [field]: { $exists: f.value.trim() !== "false" } });
    else if (f.op === "eq") and.push({ [field]: { $in: candidates(f.value) } });
    else if (f.op === "ne") and.push({ [field]: { $nin: candidates(f.value) } });
    else if (f.op === "contains") and.push({ [field]: { $regex: escapeRe(f.value.trim()), $options: "i" } });
    else and.push({ [field]: { [f.op === "gt" ? "$gt" : "$lt"]: ordered(f.value) } });
  }
  const term = q.trim();
  if (term) {
    const or: Doc[] = searchFields.map((f) => ({ [f]: { $regex: escapeRe(term), $options: "i" } }));
    or.push(...idCandidates(term).map((id) => ({ _id: id })));
    and.push({ $or: or });
  }
  return and.length ? { $and: and } : {};
}

/** Top-level field names seen in a sample, hidden ones removed, `_id` first. */
export function fieldsOf(c: string, docs: Doc[]) {
  const seen = new Set<string>(["_id"]);
  for (const d of docs) for (const k of Object.keys(d)) seen.add(k);
  return [...seen].filter((f) => !hiddenFields(c).includes(f));
}
