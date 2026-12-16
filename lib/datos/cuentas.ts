import "server-only";
import { and, asc, desc, eq, gte, inArray, lte, sql, type AnyColumn } from "drizzle-orm";
import { requireSession } from "@/lib/auth/session";
import { db, schema } from "@/lib/db/client";
import { getStock } from "@/lib/datos/cocina";
import { getConfig } from "@/lib/datos/config";
import { getMenuDia } from "@/lib/datos/menu";
import { horaBogota } from "@/lib/negocio/fechas";
import {
  deudaDe,
  estadoDeCuenta,
  estadoTiqueteras,
  inicioDeMes,
  ingresosCuentas,
  restantesTotal,
  resumenAlmuerzos,
  type AlmuerzoValidado,
  type EstadoRegistro,
  type EstadoTiquetera,
  type IngresosCuentas,
  type MovimientoBase,
  type ResumenAlmuerzos,
  type TipoPersona,
} from "@/lib/negocio/cuentas";
import type { MetodoPago } from "@/lib/negocio/cierre";

const pe = schema.persona;
const ti = schema.tiquetera;
const ac = schema.almuerzoCuenta;
const pg = schema.pagoCuenta;

export type Persona = { id: string; nombre: string; tipo: TipoPersona; activa: boolean };

export type PersonaConEstado = Persona & {
  almuerzosMes: number; // almuerzos activos este mes (cualquier tipo)
  comioHoy: number; // almuerzos activos hoy
  restantes: number; // almuerzos que le quedan en sus tiqueteras
  tiqueterasActivas: number; // tiqueteras con almuerzos por usar
  deuda: number; // deuda de fiado (negativa = saldo a favor)
};

const camposPersona = { id: pe.id, nombre: pe.nombre, tipo: pe.tipo, activa: pe.activa };
const suma = (col: AnyColumn) => sql<number>`coalesce(sum(${col}), 0)::int`;

/** Tiqueteras activas con usados y restantes, de la más antigua a la más nueva. */
async function tiqueterasDe(personaIds?: string[]): Promise<EstadoTiquetera[]> {
  const filtro = personaIds ? and(eq(ti.estado, "activo"), inArray(ti.personaId, personaIds)) : eq(ti.estado, "activo");
  const tiqs = await db()
    .select({
      id: ti.id,
      personaId: ti.personaId,
      cantidad: ti.cantidad,
      precio: ti.precio,
      metodoPago: ti.metodoPago,
      fecha: ti.fecha,
      estado: ti.estado,
    })
    .from(ti)
    .where(filtro)
    .orderBy(asc(ti.fecha), asc(ti.creadoEn));
  if (!tiqs.length) return [];
  const usados = await db()
    .select({ tiqueteraId: ac.tiqueteraId, cantidad: suma(ac.cantidad) })
    .from(ac)
    .where(and(eq(ac.estado, "activo"), inArray(ac.tiqueteraId, tiqs.map((t) => t.id))))
    .groupBy(ac.tiqueteraId);
  return estadoTiqueteras(
    tiqs,
    usados.map((u) => ({ ...u, estado: "activo" as const })),
  );
}

/** Deuda de fiado por persona (solo personas con movimientos de fiado). */
async function deudasPorPersona(personaIds?: string[]): Promise<Map<string, number>> {
  const fAlm = and(eq(ac.estado, "activo"), eq(ac.tipo, "fiado"), personaIds ? inArray(ac.personaId, personaIds) : undefined);
  const fPag = and(eq(pg.estado, "activo"), personaIds ? inArray(pg.personaId, personaIds) : undefined);
  const [cargos, pagos] = await Promise.all([
    db()
      .select({ personaId: ac.personaId, valor: sql<number>`coalesce(sum(${ac.precio} * ${ac.cantidad}), 0)::int` })
      .from(ac)
      .where(fAlm)
      .groupBy(ac.personaId),
    db().select({ personaId: pg.personaId, valor: suma(pg.monto) }).from(pg).where(fPag).groupBy(pg.personaId),
  ]);
  const m = new Map<string, number>();
  for (const c of cargos)
    m.set(c.personaId, deudaDe([{ tipo: "fiado", precio: c.valor, cantidad: 1, estado: "activo" }], []));
  for (const p of pagos) m.set(p.personaId, (m.get(p.personaId) ?? 0) - p.valor);
  return m;
}

/** Todas las personas con su estado: almuerzos del mes, de hoy, tiquetera restante y deuda. */
export async function getPersonas(hoy: string): Promise<PersonaConEstado[]> {
  await requireSession();
  const [personas, mes, deHoy, tiqs, deudas] = await Promise.all([
    db().select(camposPersona).from(pe).orderBy(asc(sql`lower(${pe.nombre})`)),
    db()
      .select({ personaId: ac.personaId, n: suma(ac.cantidad) })
      .from(ac)
      .where(and(eq(ac.estado, "activo"), gte(ac.fecha, inicioDeMes(hoy)), lte(ac.fecha, hoy)))
      .groupBy(ac.personaId),
    db()
      .select({ personaId: ac.personaId, n: suma(ac.cantidad) })
      .from(ac)
      .where(and(eq(ac.estado, "activo"), eq(ac.fecha, hoy)))
      .groupBy(ac.personaId),
    tiqueterasDe(),
    deudasPorPersona(),
  ]);
  const nMes = new Map(mes.map((x) => [x.personaId, x.n]));
  const nHoy = new Map(deHoy.map((x) => [x.personaId, x.n]));
  return personas.map((p) => {
    const propias = tiqs.filter((t) => t.personaId === p.id && t.restantes > 0);
    return {
      ...p,
      almuerzosMes: nMes.get(p.id) ?? 0,
      comioHoy: nHoy.get(p.id) ?? 0,
      restantes: restantesTotal(propias),
      tiqueterasActivas: propias.length,
      deuda: deudas.get(p.id) ?? 0,
    };
  });
}

export async function getPersona(id: string): Promise<Persona | null> {
  await requireSession();
  const [p] = await db().select(camposPersona).from(pe).where(eq(pe.id, id));
  return p ?? null;
}

// ---------- Cuenta de una persona ----------

export type AlmuerzoCuenta = {
  id: string;
  personaId: string;
  personaNombre: string;
  tiqueteraId: string | null;
  tipo: TipoPersona;
  fecha: string;
  hora: string;
  sopa: string | null;
  principio: string | null;
  carneNombre: string | null;
  jugo: string | null;
  notas: string;
  precio: number;
  precioReferencia: number;
  cantidad: number;
  estado: EstadoRegistro;
};

const camposAlmuerzo = {
  id: ac.id,
  personaId: ac.personaId,
  personaNombre: pe.nombre,
  tiqueteraId: ac.tiqueteraId,
  tipo: ac.tipo,
  fecha: ac.fecha,
  creadoEn: ac.creadoEn,
  sopa: ac.sopa,
  principio: ac.principio,
  carneNombre: ac.carneNombre,
  jugo: ac.jugo,
  notas: ac.notas,
  precio: ac.precio,
  precioReferencia: ac.precioReferencia,
  cantidad: ac.cantidad,
  estado: ac.estado,
};

const conHora = <T extends { creadoEn: Date }>({ creadoEn, ...x }: T) => ({ ...x, hora: horaBogota(creadoEn) });

export type TiqueteraDetalle = EstadoTiquetera & { hora: string; consumos: AlmuerzoCuenta[] };
export type PagoCuenta = {
  id: string;
  fecha: string;
  hora: string;
  monto: number;
  metodoPago: MetodoPago;
  nota: string;
  estado: EstadoRegistro;
};

export type Movimiento = MovimientoBase & {
  hora: string;
  descripcion: string;
  detalle: string;
  monto: number | null; // dinero del movimiento (precio de tiquetera, pago o almuerzo fiado)
  metodoPago: MetodoPago | null;
  cantidad: number; // almuerzos del registro (1 en tiqueteras y pagos)
};

export type CuentaPersona = {
  persona: Persona;
  deuda: number;
  restantes: number;
  tiqueteras: TiqueteraDetalle[]; // todas, también agotadas y anuladas (más nuevas primero)
  movimientos: (Movimiento & { saldoDeuda: number; saldoAlmuerzos: number })[]; // cronológico
};

const desc_ = (a: { sopa: string | null; principio: string | null; carneNombre: string | null; jugo: string | null }) =>
  [a.sopa ?? "Sin sopa", a.principio ?? "Sin principio", a.carneNombre ?? "—", a.jugo ?? "Sin jugo"].join(" · ");

/** Todo lo de una persona: tiqueteras con sus consumos, pagos, deuda y movimientos con saldo. */
export async function getCuentaPersona(id: string): Promise<CuentaPersona | null> {
  const persona = await getPersona(id);
  if (!persona) return null;
  const [almuerzos, tiqs, pagos] = await Promise.all([
    db()
      .select(camposAlmuerzo)
      .from(ac)
      .innerJoin(pe, eq(pe.id, ac.personaId))
      .where(eq(ac.personaId, id))
      .orderBy(asc(ac.fecha), asc(ac.creadoEn)),
    db().select().from(ti).where(eq(ti.personaId, id)).orderBy(asc(ti.fecha), asc(ti.creadoEn)),
    db().select().from(pg).where(eq(pg.personaId, id)).orderBy(asc(pg.fecha), asc(pg.creadoEn)),
  ]);
  const alm = almuerzos.map((a) => ({ ...conHora(a), orden: a.creadoEn.getTime() }));
  const estados = estadoTiqueteras(
    tiqs.map((t) => ({ ...t, estado: "activo" as const })), // también las anuladas, para mostrar sus usados
    alm,
  );
  const tiqueteras: TiqueteraDetalle[] = tiqs
    .map((t, i) => ({
      ...estados[i],
      estado: t.estado,
      hora: horaBogota(t.creadoEn),
      consumos: alm.filter((a) => a.tiqueteraId === t.id),
    }))
    .reverse();

  const movs: Movimiento[] = [
    ...alm.map((a) => ({
      id: a.id,
      clase: "almuerzo" as const,
      fecha: a.fecha,
      hora: a.hora,
      orden: a.orden,
      estado: a.estado,
      deuda: a.tipo === "fiado" ? a.precio * a.cantidad : 0,
      almuerzos: a.tipo === "tiquetera" ? -a.cantidad : 0,
      descripcion: `${a.cantidad > 1 ? `${a.cantidad} almuerzos` : "Almuerzo"}${
        a.tipo === "trabajador" ? " (trabajador)" : a.tipo === "tiquetera" ? " (tiquetera)" : " (fiado)"
      }`,
      detalle: desc_(a) + (a.notas ? ` · ${a.notas}` : ""),
      monto: a.tipo === "fiado" ? a.precio * a.cantidad : null,
      metodoPago: null,
      cantidad: a.cantidad,
    })),
    ...tiqs.map((t) => ({
      id: t.id,
      clase: "tiquetera" as const,
      fecha: t.fecha,
      hora: horaBogota(t.creadoEn),
      orden: t.creadoEn.getTime(),
      estado: t.estado,
      deuda: 0,
      almuerzos: t.cantidad,
      descripcion: `Compra de tiquetera (${t.cantidad} almuerzos)`,
      detalle: t.metodoPago === "qr" ? "Pagada por QR" : "Pagada en efectivo",
      monto: t.precio,
      metodoPago: t.metodoPago,
      cantidad: 1,
    })),
    ...pagos.map((p) => ({
      id: p.id,
      clase: "pago" as const,
      fecha: p.fecha,
      hora: horaBogota(p.creadoEn),
      orden: p.creadoEn.getTime(),
      estado: p.estado,
      deuda: -p.monto,
      almuerzos: 0,
      descripcion: "Pago",
      detalle: [p.metodoPago === "qr" ? "QR" : "Efectivo", p.nota].filter(Boolean).join(" · "),
      monto: p.monto,
      metodoPago: p.metodoPago,
      cantidad: 1,
    })),
  ];
  const movimientos = estadoDeCuenta(movs);
  return {
    persona,
    deuda: deudaDe(alm, pagos),
    restantes: restantesTotal(estados.filter((e, i) => tiqs[i].estado === "activo")),
    tiqueteras,
    movimientos,
  };
}

// ---------- Rangos, cierre y reportes ----------

/** Almuerzos de cuentas en un rango de fechas (inclusive), opcionalmente de un tipo o persona. */
export async function getAlmuerzosRango(
  desde: string,
  hasta: string,
  filtro: { tipo?: TipoPersona; personaId?: string } = {},
): Promise<AlmuerzoCuenta[]> {
  await requireSession();
  const filas = await db()
    .select(camposAlmuerzo)
    .from(ac)
    .innerJoin(pe, eq(pe.id, ac.personaId))
    .where(
      and(
        gte(ac.fecha, desde),
        lte(ac.fecha, hasta),
        filtro.tipo ? eq(ac.tipo, filtro.tipo) : undefined,
        filtro.personaId ? eq(ac.personaId, filtro.personaId) : undefined,
      ),
    )
    .orderBy(desc(ac.fecha), desc(ac.creadoEn));
  return filas.map(conHora);
}

/** Ingresos de cuentas de un día: tiqueteras vendidas y pagos de fiados, por método. */
export async function getIngresosCuentas(fecha: string): Promise<IngresosCuentas> {
  await requireSession();
  const [tiqs, pagos] = await Promise.all([
    db()
      .select({ precio: ti.precio, metodoPago: ti.metodoPago, estado: ti.estado })
      .from(ti)
      .where(eq(ti.fecha, fecha)),
    db()
      .select({ monto: pg.monto, metodoPago: pg.metodoPago, estado: pg.estado })
      .from(pg)
      .where(eq(pg.fecha, fecha)),
  ]);
  return ingresosCuentas(tiqs, pagos);
}

export type CuentasDelDia = { ingresos: IngresosCuentas; almuerzos: ResumenAlmuerzos; deudaTotal: number };

/** Para el Cierre: ingresos de cuentas, almuerzos por tipo y deuda total pendiente. */
export async function getCuentasDelDia(fecha: string): Promise<CuentasDelDia> {
  const [ingresos, almuerzos, deudas] = await Promise.all([
    getIngresosCuentas(fecha),
    getAlmuerzosRango(fecha, fecha),
    deudasPorPersona(),
  ]);
  return {
    ingresos,
    almuerzos: resumenAlmuerzos(almuerzos),
    deudaTotal: [...deudas.values()].reduce((s, d) => s + Math.max(0, d), 0),
  };
}

export type Reportes = {
  tiqueteras: { persona: Persona; restantes: number; tiqueteras: number }[];
  deudas: { persona: Persona; deuda: number }[];
  deudaTotal: number;
};

/** Tiqueteras activas con restantes (menos restantes primero) y quién debe (más deuda primero). */
export async function getReportes(hoy: string): Promise<Reportes> {
  const personas = await getPersonas(hoy);
  const tiqueteras = personas
    .filter((p) => p.tiqueterasActivas > 0)
    .map((p) => ({ persona: p, restantes: p.restantes, tiqueteras: p.tiqueterasActivas }))
    .sort((a, b) => a.restantes - b.restantes);
  const deudas = personas
    .filter((p) => p.deuda > 0)
    .map((p) => ({ persona: p, deuda: p.deuda }))
    .sort((a, b) => b.deuda - a.deuda);
  return { tiqueteras, deudas, deudaTotal: deudas.reduce((s, d) => s + d.deuda, 0) };
}

// ---------- Escritura (llamar solo desde Server Actions, tras requireSession) ----------

export async function crearPersona(nombre: string, tipo: TipoPersona): Promise<string> {
  const [p] = await db().insert(pe).values({ nombre, tipo }).returning({ id: pe.id });
  return p.id;
}

export async function actualizarPersona(id: string, cambios: Partial<Pick<Persona, "nombre" | "tipo" | "activa">>) {
  const r = await db().update(pe).set(cambios).where(eq(pe.id, id)).returning({ id: pe.id });
  return r.length > 0;
}

/** Tiqueteras activas de una persona con usados y restantes, de la más antigua a la más nueva. */
export async function getTiqueterasActivas(personaId: string): Promise<EstadoTiquetera[]> {
  return tiqueterasDe([personaId]);
}

export async function getDeuda(personaId: string): Promise<number> {
  return (await deudasPorPersona([personaId])).get(personaId) ?? 0;
}

/** Almuerzos activos de una persona en una fecha. */
export async function contarAlmuerzosDelDia(personaId: string, fecha: string): Promise<number> {
  const [r] = await db()
    .select({ n: suma(ac.cantidad) })
    .from(ac)
    .where(and(eq(ac.personaId, personaId), eq(ac.fecha, fecha), eq(ac.estado, "activo")));
  return r?.n ?? 0;
}

/**
 * Guarda un almuerzo (una fila por tiquetera si se descuenta de varias).
 * Devuelve los ids insertados.
 */
export async function insertarAlmuerzos(
  base: {
    personaId: string;
    tipo: TipoPersona;
    fecha: string;
    precio: number;
    precioReferencia: number;
  } & Omit<AlmuerzoValidado, "cantidad">,
  partes: { tiqueteraId: string | null; cantidad: number }[],
): Promise<string[]> {
  const filas = await db()
    .insert(ac)
    .values(partes.map((p) => ({ ...base, tiqueteraId: p.tiqueteraId, cantidad: p.cantidad })))
    .returning({ id: ac.id });
  return filas.map((f) => f.id);
}

/** Borra almuerzos recién insertados (solo para deshacer un choque al descontar la tiquetera). */
export async function deshacerAlmuerzos(ids: string[]): Promise<void> {
  if (ids.length) await db().delete(ac).where(inArray(ac.id, ids));
}

export async function anularAlmuerzo(id: string): Promise<boolean> {
  const r = await db()
    .update(ac)
    .set({ estado: "anulado", anuladoEn: new Date() })
    .where(and(eq(ac.id, id), eq(ac.estado, "activo")))
    .returning({ id: ac.id });
  return r.length > 0;
}

export async function insertarTiquetera(v: {
  personaId: string;
  cantidad: number;
  precio: number;
  metodoPago: MetodoPago;
  fecha: string;
}): Promise<void> {
  await db().insert(ti).values(v);
}

/** Anula la venta solo si sigue activa y no tiene ningún almuerzo activo (en una sola sentencia). */
export async function anularTiquetera(id: string): Promise<boolean> {
  const r = await db()
    .update(ti)
    .set({ estado: "anulado", anuladoEn: new Date() })
    .where(
      and(
        eq(ti.id, id),
        eq(ti.estado, "activo"),
        sql`not exists (select 1 from ${ac} where ${ac.tiqueteraId} = ${ti.id} and ${ac.estado} = 'activo')`,
      ),
    )
    .returning({ id: ti.id });
  return r.length > 0;
}

export async function insertarPago(v: {
  personaId: string;
  monto: number;
  metodoPago: MetodoPago;
  nota: string;
  fecha: string;
}): Promise<void> {
  await db().insert(pg).values(v);
}

export async function anularPago(id: string): Promise<boolean> {
  const r = await db()
    .update(pg)
    .set({ estado: "anulado", anuladoEn: new Date() })
    .where(and(eq(pg.id, id), eq(pg.estado, "activo")))
    .returning({ id: pg.id });
  return r.length > 0;
}

/** Ids de almuerzos con tiquetera (para revisar que ninguna quedó en negativo tras un choque). */
export async function tiqueterasEnNegativo(ids: string[]): Promise<boolean> {
  if (!ids.length) return false;
  const [r] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(ti)
    .where(
      and(
        inArray(ti.id, ids),
        sql`${ti.cantidad} < (select coalesce(sum(${ac.cantidad}), 0) from ${ac} where ${ac.tiqueteraId} = ${ti.id} and ${ac.estado} = 'activo')`,
      ),
    );
  return (r?.n ?? 0) > 0;
}


/** Lo que necesitan los diálogos de cuentas: menú y carnes de hoy y valores de la tiquetera. */
export async function getContextoCuentas(hoy: string) {
  const [menu, stock, cfg] = await Promise.all([getMenuDia(hoy), getStock(hoy), getConfig()]);
  return {
    menu: {
      sopas: menu.sopas,
      principios: menu.principios,
      jugos: menu.jugos,
      precioAlmuerzo: menu.precioAlmuerzo,
      precioSinSopa: menu.precioSinSopa,
      stock,
    },
    valoresTiquetera: { cantidad: cfg.tiqueteraCantidad, precio: cfg.tiqueteraPrecio },
  };
}
