import "server-only";
import type { Db, ObjectId } from "mongodb";

type WithRefs = { areaId?: ObjectId | null; plantId?: ObjectId | null; assigneeId?: ObjectId | null; reportedBy?: ObjectId | null; speciesId?: ObjectId | null };

function ids(list: (ObjectId | null | undefined)[]) {
  return Array.from(new Map(list.filter(Boolean).map((i) => [i!.toString(), i!])).values());
}

async function byId<T extends { _id: ObjectId }>(db: Db, coll: string, idList: ObjectId[], projection: Record<string, 1>) {
  if (!idList.length) return new Map<string, T>();
  const docs = (await db.collection(coll).find({ _id: { $in: idList } }, { projection }).toArray()) as unknown as T[];
  return new Map(docs.map((d) => [d._id.toString(), d]));
}

/** Attach small `area`, `plant`, `assignee`, `reporter`, `species` objects for display */
export async function enrich<T extends WithRefs>(db: Db, docs: T[]) {
  const [areas, plants, users, species] = await Promise.all([
    byId<{ _id: ObjectId; name: string; code: string }>(db, "areas", ids(docs.map((d) => d.areaId)), { name: 1, code: 1 }),
    byId<{ _id: ObjectId; tagId: string; speciesId: ObjectId }>(db, "plants", ids(docs.map((d) => d.plantId)), { tagId: 1, speciesId: 1 }),
    byId<{ _id: ObjectId; name: string }>(db, "users", ids(docs.flatMap((d) => [d.assigneeId, d.reportedBy])), { name: 1 }),
    byId<{ _id: ObjectId; name: string; latinName?: string; kind: string }>(db, "species", ids(docs.map((d) => d.speciesId)), { name: 1, latinName: 1, kind: 1 }),
  ]);
  // species names for plant refs
  const plantSpecies = await byId<{ _id: ObjectId; name: string }>(
    db, "species", ids([...plants.values()].map((p) => p.speciesId)), { name: 1 }
  );
  return docs.map((d) => {
    const plant = d.plantId ? plants.get(d.plantId.toString()) : undefined;
    return {
      ...d,
      area: d.areaId ? areas.get(d.areaId.toString()) ?? null : undefined,
      plant: plant ? { _id: plant._id, tagId: plant.tagId, speciesName: plantSpecies.get(plant.speciesId?.toString())?.name } : undefined,
      assignee: d.assigneeId ? users.get(d.assigneeId.toString()) ?? null : undefined,
      reporter: d.reportedBy ? users.get(d.reportedBy.toString()) ?? null : undefined,
      species: d.speciesId ? species.get(d.speciesId.toString()) ?? null : undefined,
    };
  });
}

export function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
