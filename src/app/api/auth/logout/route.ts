import { clearSession } from "@/lib/auth";
import { ok, route } from "@/lib/api";

export const POST = route(async () => {
  await clearSession();
  return ok({ ok: true });
});
