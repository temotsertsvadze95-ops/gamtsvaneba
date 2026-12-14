// Load .env.local / .env before anything reads process.env (imported first by scripts)
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
config({ quiet: true });
