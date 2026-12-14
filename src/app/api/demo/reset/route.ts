import { getDb } from "@/lib/db";
import { issueSession, requireUser, type UserDoc } from "@/lib/auth";
import { ApiError, notFound, ok, route } from "@/lib/api";
import { demoModeEnabled, resetDemoData } from "@/lib/demo";
import { DEMO_ACCOUNTS } from "@/lib/demo-seed";

export const maxDuration = 60;

/**
 * Admin-only, demo mode only: wipe ALL data and reload the demo dataset.
 * Everyone else's sessions end; the caller is signed back in as the demo admin.
 */
export const POST = route(async () => {
  if (!demoModeEnabled()) throw notFound();
  await requireUser("admin");
  const db = await getDb();
  const summary = await resetDemoData(db);
  const admin = await db.collection<UserDoc>("users").findOne({ email: DEMO_ACCOUNTS.admin });
  if (!admin) throw new ApiError(500, "demo admin missing after reset");
  await issueSession(admin);
  return ok({ ok: true, summary });
});
