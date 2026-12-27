import "server-only";

/** Google OAuth (authorization-code flow). Enabled only when both env vars are set. */
export const googleClientId = () => process.env.GOOGLE_CLIENT_ID;
export const googleEnabled = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const GOOGLE_STATE_COOKIE = "g_oauth";
export const googleRedirectUri = (req: Request) => new URL("/api/auth/google/callback", req.url).toString();

/** Only same-site relative paths, so ?next= can't send people to another site. */
export const safeNext = (next: string | null | undefined) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
