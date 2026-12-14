// Load env files before anything reads process.env (imported first by scripts).
// .env.development.local is what `vercel env pull` writes by default.
import { config } from "dotenv";
for (const path of [".env.local", ".env.development.local", ".env"]) config({ path, quiet: true });
