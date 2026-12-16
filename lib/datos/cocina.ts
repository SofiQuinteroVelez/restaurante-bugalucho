import "server-only";
import { asc, desc, eq, inArray, lt } from "drizzle-orm";
import { requireSession } from "@/lib/auth/session";
import { db, schema } from "@/lib/db/client";
import { calcularStock, type Carne, type StockCarne, type UsoCarne } from "@/lib/negocio/stock";

export async function getCarnes(fecha: string): Promise<Carne[]> {
  await requireSession();
  const t = schema.carneDia;
  return db()
    .select({ id: t.id, nombre: t.nombre, inicial: t.inicial })
    .from(t)
    .where(eq(t.fecha, fecha))
    .orderBy(asc(t.creadoEn), asc(t.nombre));
}

/**
 * Stock de las carnes de una fecha, calculado desde los platos del día, los desayunos
 * con carne de pedidos no anulados y los almuerzos de cuentas no anulados.
 */
export async function getStock(fecha: string, excluirPedidoId?: string): Promise<StockCarne[]> {
  const carnes = await getCarnes(fecha);
  if (!carnes.length) return [];
  const ids = carnes.map((c) => c.id);
  const pl = schema.pedidoPlato;
  const pi = schema.pedidoItem;
  const pe = schema.pedido;
  const ac = schema.almuerzoCuenta;
  const [platos, desayunos, cuentas] = await Promise.all([
    db()
      .select({ carneDiaId: pl.carneDiaId, pedidoId: pl.pedidoId, estado: pe.estado })
      .from(pl)
      .innerJoin(pe, eq(pe.id, pl.pedidoId))
      .where(inArray(pl.carneDiaId, ids)),
    db()
      .select({ carneDiaId: pi.carneDiaId, pedidoId: pi.pedidoId, estado: pe.estado, cant: pi.cant })
      .from(pi)
      .innerJoin(pe, eq(pe.id, pi.pedidoId))
      .where(inArray(pi.carneDiaId, ids)),
    // Almuerzos de cuentas (trabajadores, tiquetera y fiado): descuentan igual que los pedidos.
    db()
      .select({ carneDiaId: ac.carneDiaId, pedidoId: ac.id, estado: ac.estado, origen: ac.tipo, cant: ac.cantidad })
      .from(ac)
      .where(inArray(ac.carneDiaId, ids)),
  ]);
  const usos: UsoCarne[] = [
    ...platos.map((x) => ({ ...x, origen: "plato" as const })),
    // Cada línea de desayuno con carne es una unidad (cant = 1); se respeta cant por seguridad.
    ...desayunos.flatMap(({ cant, ...x }) => Array.from({ length: cant }, () => ({ ...x, origen: "desayuno" as const }))),
    ...cuentas,
  ];
  return calcularStock(carnes, usos, excluirPedidoId);
}

/** Nombres de las carnes del último día (antes de `fecha`) que tuvo carnes. */
export async function getNombresUltimoDia(fecha: string): Promise<string[]> {
  await requireSession();
  const t = schema.carneDia;
  const [ultimo] = await db()
    .select({ fecha: t.fecha })
    .from(t)
    .where(lt(t.fecha, fecha))
    .orderBy(desc(t.fecha))
    .limit(1);
  if (!ultimo) return [];
  const filas = await db()
    .select({ nombre: t.nombre })
    .from(t)
    .where(eq(t.fecha, ultimo.fecha))
    .orderBy(asc(t.creadoEn), asc(t.nombre));
  return filas.map((f) => f.nombre);
}
