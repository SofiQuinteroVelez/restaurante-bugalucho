import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { requireSession } from "@/lib/auth/session";
import { db, schema } from "@/lib/db/client";
import { horaBogota } from "@/lib/negocio/fechas";
import type { PedidoArmado } from "@/lib/negocio/pedido";
import type { EstadoPedido } from "@/lib/negocio/stock";

export type PlatoPedido = {
  id: string;
  sopa: string | null;
  principio: string | null; // null = Sin principio (también en pedidos anteriores a esta opción)
  carneDiaId: string | null;
  carneNombre: string | null;
  jugo: string | null;
  notas: string;
  precio: number; // sin recargo
  recargo: number; // recargo de domicilio del plato (0 en mesa)
};

export type ItemPedido = {
  id: string;
  menuItemId: string | null;
  tipo: "desayuno" | "adicion";
  nombre: string;
  precio: number;
  recargo: number; // recargo de domicilio por unidad (solo desayunos en domicilio)
  cant: number;
  carneDiaId: string | null;
  carneNombre: string | null; // carne elegida (desayunos con carne)
};

export type Pedido = {
  id: string;
  num: number;
  fecha: string;
  hora: string; // HH:MM en Bogotá
  tipo: "mesa" | "domicilio"; // los pedidos anteriores a domicilios son "mesa"
  mesa: string; // vacío en domicilios
  cliente: string | null; // cliente / dirección en domicilios
  estado: EstadoPedido;
  total: number;
  metodoPago: "efectivo" | "qr" | null;
  recibido: number | null;
  fechaPago: string | null;
  horaPago: string | null;
  platos: PlatoPedido[];
  desayunos: ItemPedido[];
  adiciones: ItemPedido[];
};

const p = schema.pedido;
const pl = schema.pedidoPlato;
const pi = schema.pedidoItem;

/** Carga pedidos con sus platos e ítems, en el orden dado. */
async function cargar(where: SQL | undefined, orden: SQL[]): Promise<Pedido[]> {
  const filas = await db()
    .select()
    .from(p)
    .where(where)
    .orderBy(...orden);
  if (!filas.length) return [];
  const ids = filas.map((f) => f.id);
  const [platos, items] = await Promise.all([
    db().select().from(pl).where(inArray(pl.pedidoId, ids)).orderBy(asc(pl.orden)),
    // Orden de inserción = orden del catálogo y de las unidades (Calentado 1, Calentado 2…)
    db().select().from(pi).where(inArray(pi.pedidoId, ids)).orderBy(asc(pi.orden), asc(pi.nombre)),
  ]);
  return filas.map((f) => {
    const its = items.filter((i) => i.pedidoId === f.id);
    const aItem = (i: (typeof its)[number]): ItemPedido => ({
      id: i.id,
      menuItemId: i.menuItemId,
      tipo: i.tipo,
      nombre: i.nombre,
      precio: i.precio,
      recargo: i.recargoDomicilio,
      cant: i.cant,
      carneDiaId: i.carneDiaId,
      carneNombre: i.carneNombre,
    });
    return {
      id: f.id,
      num: f.num,
      fecha: f.fecha,
      hora: horaBogota(f.creadoEn),
      tipo: f.tipo,
      mesa: f.mesa,
      cliente: f.cliente,
      estado: f.estado,
      total: f.total,
      metodoPago: f.metodoPago,
      recibido: f.recibido,
      fechaPago: f.fechaPago,
      horaPago: f.pagadoEn ? horaBogota(f.pagadoEn) : null,
      platos: platos
        .filter((x) => x.pedidoId === f.id)
        .map((x) => ({
          id: x.id,
          sopa: x.sopa,
          principio: x.principio,
          carneDiaId: x.carneDiaId,
          carneNombre: x.carneNombre,
          jugo: x.jugo,
          notas: x.notas,
          precio: x.precio,
          recargo: x.recargoDomicilio,
        })),
      desayunos: its.filter((i) => i.tipo === "desayuno").map(aItem),
      adiciones: its.filter((i) => i.tipo === "adicion").map(aItem),
    };
  });
}

/** Pedidos en mesa (de cualquier fecha), del más antiguo al más reciente. */
export async function getPedidosEnMesa(): Promise<Pedido[]> {
  await requireSession();
  return cargar(eq(p.estado, "mesa"), [asc(p.creadoEn)]);
}

/** Pedidos pagados en una fecha de pago, del más reciente al más antiguo. */
export async function getPagados(fechaPago: string): Promise<Pedido[]> {
  await requireSession();
  return cargar(and(eq(p.estado, "pagado"), eq(p.fechaPago, fechaPago)), [desc(p.pagadoEn)]);
}

export async function getPedido(id: string): Promise<Pedido | null> {
  await requireSession();
  const [r] = await cargar(eq(p.id, id), []);
  return r ?? null;
}

/** Pedidos todavía en mesa (de cualquier fecha), para el contador de la pestaña. */
export async function contarEnMesa(): Promise<number> {
  await requireSession();
  const [r] = await db().select({ n: count() }).from(p).where(eq(p.estado, "mesa"));
  return r?.n ?? 0;
}

// ---------- Escritura (llamar solo desde Server Actions, tras requireSession) ----------

type Lote = [BatchItem<"pg">, ...BatchItem<"pg">[]];

function filasDetalle(pedidoId: string, a: PedidoArmado) {
  const platos = a.platos.map((x) => ({
    id: x.id ?? randomUUID(),
    pedidoId,
    orden: x.orden,
    sopa: x.sopa,
    principio: x.principio,
    carneDiaId: x.carneDiaId,
    carneNombre: x.carneNombre,
    jugo: x.jugo,
    notas: x.notas,
    precio: x.precio,
    recargoDomicilio: x.recargo,
  }));
  const items = a.items.map((x, orden) => ({
    id: randomUUID(),
    orden,
    pedidoId,
    menuItemId: x.menuItemId,
    tipo: x.tipo,
    nombre: x.nombre,
    precio: x.precio,
    recargoDomicilio: x.recargo,
    cant: x.cant,
    carneDiaId: x.carneDiaId,
    carneNombre: x.carneNombre,
  }));
  return { platos, items };
}

function esDuplicado(e: unknown): boolean {
  for (let x: unknown = e; x && typeof x === "object"; x = (x as { cause?: unknown }).cause) {
    if ((x as { code?: unknown }).code === "23505") return true;
  }
  return false;
}

/**
 * Crea el pedido con el siguiente número del día, en una sola transacción.
 * Si dos pedidos chocan por el número, reintenta.
 */
export async function crearPedido(fecha: string, a: PedidoArmado): Promise<string> {
  for (let intento = 0; ; intento++) {
    const id = randomUUID();
    const { platos, items } = filasDetalle(id, a);
    const lote: Lote = [
      db()
        .insert(p)
        .values({
          id,
          fecha,
          num: sql`(select coalesce(max(num), 0) + 1 from pedido where fecha = ${fecha})`,
          tipo: a.tipo,
          mesa: a.mesa,
          cliente: a.cliente,
          estado: "mesa",
          total: a.total,
        }),
    ];
    if (platos.length) lote.push(db().insert(pl).values(platos));
    if (items.length) lote.push(db().insert(pi).values(items));
    try {
      await db().batch(lote);
      return id;
    } catch (e) {
      if (intento < 4 && esDuplicado(e)) continue;
      throw e;
    }
  }
}

/** Reemplaza el contenido de un pedido en mesa, en una sola transacción. */
export async function actualizarPedido(id: string, a: PedidoArmado): Promise<void> {
  const { platos, items } = filasDetalle(id, a);
  const lote: Lote = [
    db()
      .update(p)
      .set({ tipo: a.tipo, mesa: a.mesa, cliente: a.cliente, total: a.total })
      .where(and(eq(p.id, id), eq(p.estado, "mesa"))),
    db().delete(pl).where(eq(pl.pedidoId, id)),
    db().delete(pi).where(eq(pi.pedidoId, id)),
  ];
  if (platos.length) lote.push(db().insert(pl).values(platos));
  if (items.length) lote.push(db().insert(pi).values(items));
  await db().batch(lote);
}

/** Cambia el estado solo si el pedido está en el estado esperado. Devuelve si cambió. */
export async function cambiarEstado(
  id: string,
  desde: EstadoPedido,
  cambios: Partial<typeof p.$inferInsert>,
): Promise<boolean> {
  const r = await db()
    .update(p)
    .set(cambios)
    .where(and(eq(p.id, id), eq(p.estado, desde)))
    .returning({ id: p.id });
  return r.length > 0;
}
