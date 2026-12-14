import "server-only";
import { requireSession } from "@/lib/auth/session";
import { esFechaValida, fechaBogota } from "@/lib/negocio/fechas";

/**
 * "Hoy" en Bogotá dentro de un componente de servidor. Verifica la sesión primero:
 * con Cache Components la hora solo puede leerse después de un dato de la petición.
 */
export async function hoy(): Promise<string> {
  await requireSession();
  return fechaBogota();
}

/** Fecha elegida con ?fecha=YYYY-MM-DD; si falta o no es válida, hoy en Bogotá. */
export async function fechaElegida(searchParams: Promise<Record<string, string | string[] | undefined>>): Promise<string> {
  await requireSession();
  const f = (await searchParams).fecha;
  return esFechaValida(f) ? f : fechaBogota();
}
