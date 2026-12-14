/**
 * Demo data seeder (Georgian). Works with every store (see src/lib/db.ts):
 *   - MONGODB_URI set              → MongoDB / Atlas
 *   - KV_REST_API_URL/TOKEN set    → Upstash Redis (e.g. the one your Vercel project uses)
 *   - neither                      → local file store in .data/
 *
 *   npm run seed            → refuses if the database already has users
 *   npm run seed -- --reset → DROPS all app collections + photos first
 */
import "./load-env";
import { closeDb, getDb, storeKind } from "@/lib/db";
import { clearPhotos } from "@/lib/photo-store";
import { APP_COLLECTIONS, DEMO_PASSWORD, seedDemoData } from "@/lib/demo-seed";

const RESET = process.argv.includes("--reset");

async function main() {
  console.log(`Seeding ${{ local: "LOCAL file store (.data/)", redis: "Upstash Redis", mongodb: "MongoDB" }[storeKind()]}…`);
  const db = await getDb();

  if (RESET) {
    for (const c of APP_COLLECTIONS) await db.collection(c).drop().catch(() => {});
    await clearPhotos();
    console.log("✓ collections dropped");
  } else if (await db.collection("users").countDocuments()) {
    console.error("Database already has users. Run with --reset to wipe and reseed.");
    process.exit(1);
  }

  const s = await seedDemoData(db);
  console.log(`✓ seeded: ${s.users.length} users, ${s.species} species, ${s.areas} areas, ${s.plants} plants, ${s.tasks} tasks, ${s.schedules} schedules, ${s.issues} issues`);
  console.log(`\nDemo logins (password: ${DEMO_PASSWORD}):`);
  for (const u of s.users) console.log(`  ${u.role.padEnd(9)} ${u.email}`);
  console.log(`  + ${s.photos} sample photos`);
  await closeDb();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
