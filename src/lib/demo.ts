import "server-only";
import type { Db } from "mongodb";
import { APP_COLLECTIONS, DEMO_ACCOUNTS, seedDemoData } from "./demo-seed";
import { clearPhotos } from "./photo-store";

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

const LOCK = "demo-seed";
type MetaDoc = { _id: string; startedAt: Date };

async function acquireLock(db: Db): Promise<boolean> {
  const meta = db.collection<MetaDoc>("meta");
  try {
    await meta.insertOne({ _id: LOCK, startedAt: new Date() });
    return true;
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e;
    // take over a stale lock left by a crashed seeder
    const lock = await meta.findOne({ _id: LOCK });
    if (lock && Date.now() - new Date(lock.startedAt).getTime() > 120_000) await meta.deleteOne({ _id: LOCK });
    return false;
  }
}
const releaseLock = (db: Db) => db.collection<MetaDoc>("meta").deleteOne({ _id: LOCK });
const lockHeld = async (db: Db) => !!(await db.collection<MetaDoc>("meta").findOne({ _id: LOCK }));

/**
 * Seed the demo dataset once if the database is empty. A lock document guarantees that
 * simultaneous first clicks (or several serverless instances) seed only once, and that
 * nobody logs in halfway through a seed or a reset.
 */
export async function ensureDemoData(db: Db): Promise<"seeded" | "present"> {
  const users = db.collection("users");
  for (let i = 0; i < 90; i++) {
    if (await lockHeld(db)) {
      await sleep(500);
      continue;
    }
    if ((await users.estimatedDocumentCount()) > 0) return "present";
    if (!(await acquireLock(db))) {
      await sleep(500);
      continue;
    }
    try {
      await seedDemoData(db);
      return "seeded";
    } finally {
      await releaseLock(db);
    }
  }
  throw new Error("დემო მონაცემების ჩატვირთვას დიდი დრო დასჭირდა — სცადეთ თავიდან");
}

/** Wipe everything (all users, data and photos) and load a fresh demo dataset. */
export async function resetDemoData(db: Db) {
  if (!(await acquireLock(db))) throw new Error("დემო მონაცემები უკვე იტვირთება — სცადეთ რამდენიმე წამში");
  try {
    for (const c of APP_COLLECTIONS) await db.collection(c).drop().catch(() => {});
    await clearPhotos();
    return await seedDemoData(db);
  } finally {
    await releaseLock(db);
  }
}
