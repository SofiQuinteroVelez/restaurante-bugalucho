import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function crear() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta la variable de entorno DATABASE_URL");
  return drizzle({ client: neon(url), schema });
}

type DB = ReturnType<typeof crear>;
let instancia: DB | undefined;

/** Conexión perezosa: solo falla si se usa sin DATABASE_URL (no durante el build). */
export function db(): DB {
  instancia ??= crear();
  return instancia;
}

export { schema };
