import "server-only";
import { and, asc, desc, eq, lt, or, sql } from "drizzle-orm";
import { requireSession } from "@/lib/auth/session";
import { db, schema } from "@/lib/db/client";

export const PRECIO_ALMUERZO_INICIAL = 15000;

import { PRECIO_SIN_SOPA_INICIAL, RECARGO_DOMICILIO_INICIAL, type MenuDia } from "@/lib/negocio/menu";

export type { MenuDia };

export type ItemMenu = { id: string; tipo: "desayuno" | "adicion"; nombre: string; precio: number; llevaCarne: boolean };

/**
 * Menú de una fecha. Si aún no se ha guardado, devuelve las listas vacías
 * y los dos precios del último día registrado (o los precios iniciales).
 */
export async function getMenuDia(fecha: string): Promise<MenuDia> {
  await requireSession();
  const [fila] = await db().select().from(schema.menuDia).where(eq(schema.menuDia.fecha, fecha));
  if (fila) return fila;
  const [anterior] = await db()
    .select({
      precio: schema.menuDia.precioAlmuerzo,
      sinSopa: schema.menuDia.precioSinSopa,
      recargo: schema.menuDia.recargoDomicilio,
    })
    .from(schema.menuDia)
    .where(lt(schema.menuDia.fecha, fecha))
    .orderBy(desc(schema.menuDia.fecha))
    .limit(1);
  return {
    fecha,
    precioAlmuerzo: anterior?.precio ?? PRECIO_ALMUERZO_INICIAL,
    precioSinSopa: anterior?.sinSopa ?? PRECIO_SIN_SOPA_INICIAL,
    recargoDomicilio: anterior?.recargo ?? RECARGO_DOMICILIO_INICIAL,
    sopas: [],
    principios: [],
    jugos: [],
  };
}

/** Último día antes de `fecha` que tenga sopas, principios o jugos. */
export async function getUltimoMenuConOpciones(fecha: string): Promise<MenuDia | null> {
  await requireSession();
  const m = schema.menuDia;
  const [fila] = await db()
    .select()
    .from(m)
    .where(
      and(
        lt(m.fecha, fecha),
        or(
          sql`cardinality(${m.sopas}) > 0`,
          sql`cardinality(${m.principios}) > 0`,
          sql`cardinality(${m.jugos}) > 0`,
        ),
      ),
    )
    .orderBy(desc(m.fecha))
    .limit(1);
  return fila ?? null;
}

/** Guarda (crea o actualiza) el menú de una fecha. Llamar solo tras requireSession. */
export async function guardarMenuDia(menu: MenuDia): Promise<void> {
  await db()
    .insert(schema.menuDia)
    .values(menu)
    .onConflictDoUpdate({
      target: schema.menuDia.fecha,
      set: {
        precioAlmuerzo: menu.precioAlmuerzo,
        precioSinSopa: menu.precioSinSopa,
        recargoDomicilio: menu.recargoDomicilio,
        sopas: menu.sopas,
        principios: menu.principios,
        jugos: menu.jugos,
      },
    });
}

/** Desayunos y adiciones activos, en orden. */
export async function getItemsMenu(): Promise<ItemMenu[]> {
  await requireSession();
  const t = schema.menuItem;
  return db()
    .select({ id: t.id, tipo: t.tipo, nombre: t.nombre, precio: t.precio, llevaCarne: t.llevaCarne })
    .from(t)
    .where(eq(t.activo, true))
    .orderBy(asc(t.orden), asc(t.creadoEn));
}
