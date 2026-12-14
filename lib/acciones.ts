import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";

import type { Resultado } from "@/lib/tipos";

export type { Resultado };

/** Error esperado que se muestra tal cual al usuario. */
export class ErrorUsuario extends Error {}

/**
 * Envuelve una Server Action: verifica sesión, valida la entrada con zod,
 * ejecuta y refresca todas las pantallas. Nunca confía en datos del cliente.
 */
export async function ejecutar<S extends z.ZodType, T>(
  esquema: S,
  entrada: unknown,
  fn: (datos: z.infer<S>) => Promise<T>,
): Promise<Resultado<T>> {
  await requireSession();
  const p = esquema.safeParse(entrada);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Datos no válidos" };
  try {
    const data = await fn(p.data);
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (e) {
    if (e instanceof ErrorUsuario) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "No se pudo guardar. Intenta de nuevo." };
  }
}

// Validadores comunes
export const zPesos = z
  .number({ error: "Escribe un valor válido" })
  .int("Sin decimales")
  .min(0, "No puede ser negativo")
  .max(100_000_000, "Valor demasiado alto");
export const zTexto = (campo: string, max = 200) =>
  z.string().trim().min(1, `Escribe ${campo}`).max(max, `${campo} es demasiado largo`);
export const zId = z.uuid("Identificador no válido");
