import { z } from "zod";
import { getDb } from "@/lib/db";
import { issueSession, publicUser, type UserDoc } from "@/lib/auth";
import { ApiError, notFound, ok, parseBody, route } from "@/lib/api";
import { demoModeEnabled, ensureDemoData } from "@/lib/demo";
import { DEMO_ACCOUNTS } from "@/lib/demo-seed";

// first click on an empty database seeds the demo dataset (a few seconds on Upstash)
export const maxDuration = 60;

const schema = z.object({ role: z.enum(["admin", "manager", "employee"]) });

/** One-click demo login — only exists while DEMO_MODE=true */
export const POST = route(async (req) => {
  if (!demoModeEnabled()) throw notFound();
  const { role } = await parseBody(req, schema);
  const db = await getDb();
  const seeded = await ensureDemoData(db);
  const user = await db.collection<UserDoc>("users").findOne({ email: DEMO_ACCOUNTS[role] });
  if (!user)
    throw new ApiError(
      409,
      "ბაზაში უკვე არის სხვა მომხმარებლები, დემო ანგარიშები კი არა. შედით ჩვეულებრივ, ან გაასუფთავეთ ბაზა: npm run seed -- --reset"
    );
  if (!user.active) throw new ApiError(403, "ეს დემო ანგარიში დეაქტივირებულია");
  await issueSession(user);
  return ok({ user: publicUser(user), seeded: seeded === "seeded", redirect: role === "employee" ? "/my-tasks" : "/" });
});
