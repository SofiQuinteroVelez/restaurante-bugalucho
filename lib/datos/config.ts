import "server-only";
import { eq } from "drizzle-orm";
import { requireSession } from "@/lib/auth/session";
import { db, schema } from "@/lib/db/client";

export type Config = { nombre: string; semanalesEnCierre: boolean };

const POR_DEFECTO: Config = { nombre: "Mi Restaurante", semanalesEnCierre: true };

export async function getConfig(): Promise<Config> {
  await requireSession();
  const [fila] = await db().select().from(schema.config).where(eq(schema.config.id, 1));
  return fila ? { nombre: fila.nombre, semanalesEnCierre: fila.semanalesEnCierre } : POR_DEFECTO;
}

/** Guarda cambios en la fila única de configuración (la crea si no existe). Llamar solo tras requireSession. */
export async function guardarConfig(cambios: Partial<Config>): Promise<void> {
  await db()
    .insert(schema.config)
    .values({ id: 1, ...POR_DEFECTO, ...cambios })
    .onConflictDoUpdate({ target: schema.config.id, set: cambios });
}
