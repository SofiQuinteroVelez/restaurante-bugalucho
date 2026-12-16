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

/** Rango ?desde=&hasta= (YYYY-MM-DD); si falta o no es válido, del primer día del mes a hoy. */
export async function rangoElegido(
  searchParams: Promise<Record<string, string | string[] | undefined>>,
): Promise<{ hoy: string; desde: string; hasta: string }> {
  await requireSession();
  const sp = await searchParams;
  const hoy = fechaBogota();
  const ok = esFechaValida(sp.desde) && esFechaValida(sp.hasta) && sp.desde <= sp.hasta;
  return ok ? { hoy, desde: sp.desde as string, hasta: sp.hasta as string } : { hoy, desde: `${hoy.slice(0, 7)}-01`, hasta: hoy };
}
