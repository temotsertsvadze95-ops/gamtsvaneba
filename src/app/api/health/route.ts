import { connection } from "next/server";
import { getDb, storeKind } from "@/lib/db";
import { ok } from "@/lib/api";
import { jwtKeySource } from "@/lib/jwt";
import { demoModeEnabled } from "@/lib/demo";
import { googleEnabled } from "@/lib/google";

/**
 * Public deployment check — reveals no secrets, only whether things are configured.
 * Open https://<your-app>/api/health after deploying.
 */
export async function GET() {
  await connection();
  const store = storeKind();
  const jwtKeys = jwtKeySource();
  const jwtConfigured = jwtKeys !== "missing";
  let database: "ok" | "error" = "error";
  let databaseError: string | undefined;
  let users = 0;
  try {
    const db = await getDb();
    users = await db.collection("users").estimatedDocumentCount();
    database = "ok";
  } catch (e) {
    databaseError = (e as Error).message;
  }
  const problems = [
    ...(database === "error" ? [`database: ${databaseError}`] : []),
    ...(!jwtConfigured ? ["JWT_ACCESS_SECRET / JWT_REFRESH_SECRET missing or shorter than 32 characters"] : []),
    ...(process.env.VERCEL && store === "local" ? ["no database configured for Vercel"] : []),
  ];
  return ok(
    {
      status: problems.length ? "misconfigured" : "ok",
      store,
      database,
      jwtConfigured,
      jwtKeys,
      demoMode: demoModeEnabled(),
      google: googleEnabled(),
      needsSetup: database === "ok" ? users === 0 : undefined,
      problems,
    },
    { status: problems.length ? 503 : 200, headers: { "Cache-Control": "no-store" } }
  );
}
