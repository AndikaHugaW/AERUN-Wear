import { defineConfig } from "drizzle-kit";
import { loadLocalEnv } from "./scripts/load-env";

loadLocalEnv();

// Migrasi memakai koneksi unpooled (langsung), bukan pooled.
export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? "",
  },
  strict: true,
  verbose: true,
});
