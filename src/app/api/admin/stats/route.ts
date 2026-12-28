import { getDb, storeKind } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import { ADMIN_COLLECTIONS, dateFieldOf } from "@/lib/admin-collections";

/** Per-collection statistics for the admin dashboard. */
export const GET = route(async () => {
  await requireUser("admin");
  const db = await getDb();
  const weekAgo = new Date(Date.now() - 7 * 86400_000);
  const mongo = storeKind() === "mongodb";

  const collections = await Promise.all(
    Object.entries(ADMIN_COLLECTIONS).map(async ([name, cfg]) => {
      const col = db.collection(name);
      const dateField = dateFieldOf(name);
      const [count, last7, newest, groups, size] = await Promise.all([
        col.countDocuments({}),
        dateField ? col.countDocuments({ [dateField]: { $gte: weekAgo } }) : null,
        dateField ? col.findOne({ [dateField]: { $exists: true } }, { sort: { [dateField]: -1 }, projection: { [dateField]: 1 } }) : null,
        cfg.group
          ? col.aggregate<{ _id: unknown; n: number }>([{ $group: { _id: `$${cfg.group}`, n: { $sum: 1 } } }, { $sort: { n: -1 } }]).toArray()
          : [],
        // storage size exists only on real MongoDB; a collection that was never created has none
        mongo
          ? col.aggregate<{ storageStats?: { size?: number; storageSize?: number } }>([{ $collStats: { storageStats: {} } }]).toArray()
              .then((r) => r[0]?.storageStats?.size ?? null)
              .catch(() => null)
          : null,
      ]);
      return {
        name,
        label: cfg.label,
        group: cfg.group ?? null,
        count,
        last7,
        newest: newest && dateField ? (newest[dateField] as Date | undefined) ?? null : null,
        groups: groups.map((g) => ({ value: g._id === undefined || g._id === null ? "—" : String(g._id), count: g.n })),
        sizeBytes: size,
      };
    })
  );
  return ok({ store: storeKind(), collections });
});
