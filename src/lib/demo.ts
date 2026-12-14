import "server-only";
import type { Db } from "mongodb";
import { DEMO_ACCOUNTS, seedDemoData } from "./demo-seed";

/**
 * Demo mode (DEMO_MODE=true): one-click login as admin / manager / employee, with the demo
 * dataset loaded automatically into an empty database. Anyone who can open the site can then
 * act as admin — turn it off (remove DEMO_MODE) before real use.
 */
export function demoModeEnabled() {
  return ["1", "true", "yes", "on"].includes((process.env.DEMO_MODE ?? "").trim().toLowerCase());
}

export type DemoRole = keyof typeof DEMO_ACCOUNTS;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Seed the demo dataset once if the database is empty. A lock document guarantees that
 * simultaneous first clicks (or several serverless instances) seed only once.
 */
export async function ensureDemoData(db: Db): Promise<"seeded" | "present"> {
  const users = db.collection("users");
  const meta = db.collection<{ _id: string; startedAt: Date }>("meta");
  for (let i = 0; i < 60; i++) {
    if ((await users.estimatedDocumentCount()) > 0) return "present";
    try {
      await meta.insertOne({ _id: "demo-seed", startedAt: new Date() });
    } catch (e) {
      if ((e as { code?: number }).code !== 11000) throw e;
      // someone else is seeding — wait for them; take over a stale lock (crashed seeder)
      const lock = await meta.findOne({ _id: "demo-seed" });
      if (lock && Date.now() - new Date(lock.startedAt).getTime() > 120_000) await meta.deleteOne({ _id: "demo-seed" });
      await sleep(500);
      continue;
    }
    try {
      await seedDemoData(db);
      return "seeded";
    } finally {
      await meta.deleteOne({ _id: "demo-seed" });
    }
  }
  throw new Error("დემო მონაცემების ჩატვირთვას დიდი დრო დასჭირდა — სცადეთ თავიდან");
}
