import { z } from "zod";
import { getDb } from "@/lib/db";
import { issueSession, publicUser, type UserDoc } from "@/lib/auth";
import { ApiError, notFound, ok, parseBody, route } from "@/lib/api";
import { demoModeEnabled, ensureDemoData, resetDemoData } from "@/lib/demo";
import { DEMO_ACCOUNTS } from "@/lib/demo-seed";

// first click on an empty database seeds the demo dataset (a few seconds on Upstash)
export const maxDuration = 60;

const schema = z.object({
  role: z.enum(["admin", "manager", "employee"]),
  /** the database has other (non-demo) data: replace it with the demo dataset — the login page asks first */
  replaceExisting: z.boolean().optional(),
});

/** One-click demo login — only exists while DEMO_MODE=true */
export const POST = route(async (req) => {
  if (!demoModeEnabled()) throw notFound();
  const { role, replaceExisting } = await parseBody(req, schema);
  const db = await getDb();
  let seeded = (await ensureDemoData(db)) === "seeded";
  const users = db.collection<UserDoc>("users");
  let user = await users.findOne({ email: DEMO_ACCOUNTS[role] });
  if (!user && replaceExisting) {
    // demo mode already lets anyone act as admin, and admins can reset — so this grants nothing new
    await resetDemoData(db);
    seeded = true;
    user = await users.findOne({ email: DEMO_ACCOUNTS[role] });
  }
  if (!user)
    throw new ApiError(
      409,
      "ბაზაში უკვე არის სხვა მომხმარებლები, დემო ანგარიშები კი არა. დემო მონაცემების ჩატვირთვა არსებულ მონაცემებს წაშლის."
    );
  if (!user.active) throw new ApiError(403, "ეს დემო ანგარიში დეაქტივირებულია");
  await issueSession(user);
  return ok({ user: publicUser(user), seeded, redirect: role === "employee" ? "/my-tasks" : "/dashboard" });
});
