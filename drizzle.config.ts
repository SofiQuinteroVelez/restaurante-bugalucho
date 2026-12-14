import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// En local lee .env.local; en producción usa las variables del entorno.
config({ path: ".env.local", quiet: true });

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  // Migraciones por conexión directa (sin pooler) si está disponible
  dbCredentials: { url: (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL)! },
  strict: true,
});
