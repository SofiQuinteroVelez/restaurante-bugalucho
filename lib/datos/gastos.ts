import "server-only";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { requireSession } from "@/lib/auth/session";
import { db, schema } from "@/lib/db/client";
import type { TipoGasto } from "@/lib/negocio/cierre";

export type Gasto = { id: string; fecha: string; descripcion: string; monto: number; tipo: TipoGasto };

const g = schema.gasto;
const campos = { id: g.id, fecha: g.fecha, descripcion: g.descripcion, monto: g.monto, tipo: g.tipo };

export async function getGastos(fecha: string): Promise<Gasto[]> {
  await requireSession();
  return db().select(campos).from(g).where(eq(g.fecha, fecha)).orderBy(asc(g.creadoEn));
}

/** Gastos semanales entre dos fechas (inclusive). */
export async function getSemanales(desde: string, hasta: string): Promise<Gasto[]> {
  await requireSession();
  return db()
    .select(campos)
    .from(g)
    .where(and(eq(g.tipo, "semanal"), gte(g.fecha, desde), lte(g.fecha, hasta)))
    .orderBy(asc(g.fecha), asc(g.creadoEn));
}
