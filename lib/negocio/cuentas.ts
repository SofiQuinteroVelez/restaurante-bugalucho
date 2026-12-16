// Cuentas: trabajadores (almuerzo regalado), clientes con tiquetera y fiados (pagan después).
// Lógica pura: la usan el servidor (fuente de verdad), las pantallas y las pruebas.
// Los saldos nunca se guardan: se calculan desde los registros activos (los anulados no cuentan).

import type { MetodoPago } from "./cierre";

export type TipoPersona = "trabajador" | "tiquetera" | "fiado";
export type EstadoRegistro = "activo" | "anulado";

export const TIPOS_PERSONA: TipoPersona[] = ["trabajador", "tiquetera", "fiado"];
export const NOMBRE_TIPO: Record<TipoPersona, string> = {
  trabajador: "Trabajador",
  tiquetera: "Tiquetera",
  fiado: "Paga después (fiado)",
};

export const TIQUETERA_CANTIDAD_INICIAL = 10;
export const TIQUETERA_PRECIO_INICIAL = 160_000;
export const MAX_CANT_ALMUERZO = 20;

export type TiqueteraReg = {
  id: string;
  personaId: string;
  cantidad: number;
  precio: number;
  metodoPago: MetodoPago;
  fecha: string;
  estado: EstadoRegistro;
};

export type AlmuerzoReg = {
  id: string;
  personaId: string;
  tiqueteraId: string | null;
  tipo: TipoPersona;
  fecha: string;
  precio: number; // cobrado por unidad
  precioReferencia: number; // valor comercial por unidad
  cantidad: number;
  estado: EstadoRegistro;
};

export type PagoReg = {
  id: string;
  personaId: string;
  fecha: string;
  monto: number;
  metodoPago: MetodoPago;
  estado: EstadoRegistro;
};

const activo = (x: { estado: EstadoRegistro }) => x.estado === "activo";

/**
 * Precio de un almuerzo de cuenta. Nunca lleva recargo de domicilio.
 * - precioReferencia: con sopa = precio del almuerzo; sin sopa = precio sin sopa.
 * - precio cobrado: solo el fiado paga (suma a la deuda); trabajador y tiquetera, 0.
 */
export function precioAlmuerzoCuenta(
  tipo: TipoPersona,
  sopa: string | null | undefined,
  menu: { precioAlmuerzo: number; precioSinSopa: number },
): { precio: number; precioReferencia: number } {
  const precioReferencia = (sopa ?? "").trim() ? menu.precioAlmuerzo : menu.precioSinSopa;
  return { precio: tipo === "fiado" ? precioReferencia : 0, precioReferencia };
}

// ---------- Tiqueteras ----------

export type EstadoTiquetera = TiqueteraReg & { usados: number; restantes: number };

/**
 * Comprados, usados y restantes de cada tiquetera activa, de la más antigua a la más nueva
 * (en el orden en que vienen; el servidor las trae por fecha y hora de compra).
 */
export function estadoTiqueteras(tiqueteras: TiqueteraReg[], almuerzos: Pick<AlmuerzoReg, "tiqueteraId" | "cantidad" | "estado">[]): EstadoTiquetera[] {
  const usados = new Map<string, number>();
  for (const a of almuerzos) {
    if (a.tiqueteraId && activo(a)) usados.set(a.tiqueteraId, (usados.get(a.tiqueteraId) ?? 0) + a.cantidad);
  }
  return tiqueteras.filter(activo).map((t) => {
    const u = usados.get(t.id) ?? 0;
    return { ...t, usados: u, restantes: t.cantidad - u };
  });
}

export function restantesTotal(estados: Pick<EstadoTiquetera, "restantes">[]): number {
  return estados.reduce((s, t) => s + Math.max(0, t.restantes), 0);
}

/**
 * De qué tiqueteras se descuentan `cantidad` almuerzos: primero de la más antigua.
 * Si no alcanzan, no se puede registrar (hay que vender una nueva).
 */
export function asignarTiqueteras(
  estados: Pick<EstadoTiquetera, "id" | "restantes">[],
  cantidad: number,
): { ok: true; partes: { tiqueteraId: string; cantidad: number }[] } | { ok: false; error: string } {
  const disponibles = restantesTotal(estados);
  if (disponibles <= 0) return { ok: false, error: "La tiquetera no tiene almuerzos disponibles. Vende una nueva." };
  if (disponibles < cantidad)
    return {
      ok: false,
      error: `Solo quedan ${disponibles} almuerzo${disponibles === 1 ? "" : "s"} en la tiquetera. Vende una nueva.`,
    };
  const partes: { tiqueteraId: string; cantidad: number }[] = [];
  let falta = cantidad;
  for (const t of estados) {
    if (falta === 0) break;
    const n = Math.min(falta, Math.max(0, t.restantes));
    if (n > 0) {
      partes.push({ tiqueteraId: t.id, cantidad: n });
      falta -= n;
    }
  }
  return { ok: true, partes };
}

/** Solo se puede anular la venta de una tiquetera si no se ha usado ningún almuerzo de ella. */
export function puedeAnularTiquetera(t: Pick<EstadoTiquetera, "usados" | "estado">): boolean {
  return t.estado === "activo" && t.usados === 0;
}

// ---------- Fiado ----------

/** Deuda = almuerzos fiados activos − pagos activos. Negativa = saldo a favor. */
export function deudaDe(
  almuerzos: Pick<AlmuerzoReg, "tipo" | "precio" | "cantidad" | "estado">[],
  pagos: Pick<PagoReg, "monto" | "estado">[],
): number {
  let d = 0;
  for (const a of almuerzos) if (a.tipo === "fiado" && activo(a)) d += a.precio * a.cantidad;
  for (const p of pagos) if (activo(p)) d -= p.monto;
  return d;
}

/** Un pago debe ser mayor que 0 y no puede pasar de lo que se debe. */
export function validarPago(monto: number, deuda: number): string | null {
  if (!Number.isInteger(monto) || monto <= 0) return "Escribe un monto mayor que 0";
  if (deuda <= 0) return "Esta persona no tiene deuda";
  if (monto > deuda) return `El pago no puede ser mayor que la deuda (${deuda})`;
  return null;
}

// ---------- Cierre y reportes ----------

export type IngresosCuentas = { ef: number; qr: number; total: number; nTiqueteras: number; nPagos: number };

/**
 * Ingresos de cuentas de un día: ventas de tiqueteras y pagos de fiados (ya filtrados por fecha).
 * Consumir almuerzos (trabajador, tiquetera o fiado) no es ingreso.
 */
export function ingresosCuentas(
  tiqueteras: Pick<TiqueteraReg, "precio" | "metodoPago" | "estado">[],
  pagos: Pick<PagoReg, "monto" | "metodoPago" | "estado">[],
): IngresosCuentas {
  const r: IngresosCuentas = { ef: 0, qr: 0, total: 0, nTiqueteras: 0, nPagos: 0 };
  const sumar = (monto: number, m: MetodoPago) => {
    if (m === "qr") r.qr += monto;
    else r.ef += monto;
  };
  for (const t of tiqueteras) {
    if (!activo(t)) continue;
    sumar(t.precio, t.metodoPago);
    r.nTiqueteras++;
  }
  for (const p of pagos) {
    if (!activo(p)) continue;
    sumar(p.monto, p.metodoPago);
    r.nPagos++;
  }
  r.total = r.ef + r.qr;
  return r;
}

export type ResumenAlmuerzos = {
  trabajador: { n: number; valor: number }; // valor = costo de almuerzos regalados (informativo)
  tiquetera: { n: number };
  fiado: { n: number; valor: number }; // valor = lo que suma a la deuda
};

/** Cantidad de almuerzos activos por tipo (ya filtrados por fecha o rango). */
export function resumenAlmuerzos(almuerzos: Pick<AlmuerzoReg, "tipo" | "precio" | "precioReferencia" | "cantidad" | "estado">[]): ResumenAlmuerzos {
  const r: ResumenAlmuerzos = { trabajador: { n: 0, valor: 0 }, tiquetera: { n: 0 }, fiado: { n: 0, valor: 0 } };
  for (const a of almuerzos) {
    if (!activo(a)) continue;
    if (a.tipo === "trabajador") {
      r.trabajador.n += a.cantidad;
      r.trabajador.valor += a.precioReferencia * a.cantidad;
    } else if (a.tipo === "tiquetera") {
      r.tiquetera.n += a.cantidad;
    } else {
      r.fiado.n += a.cantidad;
      r.fiado.valor += a.precio * a.cantidad;
    }
  }
  return r;
}

// ---------- Estado de cuenta ----------

export type MovimientoBase = {
  id: string;
  clase: "almuerzo" | "tiquetera" | "pago";
  fecha: string;
  orden: number; // instante (ms) para ordenar dentro del día
  estado: EstadoRegistro;
  deuda: number; // cuánto cambia la deuda (+ almuerzo fiado, − pago)
  almuerzos: number; // cuánto cambian los almuerzos de tiquetera (+ venta, − consumo)
};

/**
 * Movimientos en orden cronológico con el saldo después de cada uno.
 * Los anulados se muestran pero no cambian el saldo.
 */
export function estadoDeCuenta<M extends MovimientoBase>(movs: M[]): (M & { saldoDeuda: number; saldoAlmuerzos: number })[] {
  const orden = [...movs].sort((a, b) => (a.fecha === b.fecha ? a.orden - b.orden : a.fecha < b.fecha ? -1 : 1));
  let deuda = 0;
  let almuerzos = 0;
  return orden.map((m) => {
    if (m.estado === "activo") {
      deuda += m.deuda;
      almuerzos += m.almuerzos;
    }
    return { ...m, saldoDeuda: deuda, saldoAlmuerzos: almuerzos };
  });
}

// ---------- Validar un almuerzo contra el menú del día ----------

export type BorradorAlmuerzo = {
  sopa: string | null;
  principio: string | null;
  carneDiaId: string | null;
  jugo: string | null;
  notas: string;
  cantidad: number;
};

export type AlmuerzoValidado = BorradorAlmuerzo & { carneNombre: string | null };

const limpiar = (s: string | null | undefined) => {
  const v = (s ?? "").trim();
  return v === "" ? null : v;
};

/** Sopa, principio y jugo deben estar en el menú de hoy; la carne es obligatoria si cocina registró carnes. */
export function validarAlmuerzo(
  b: BorradorAlmuerzo,
  menu: { sopas: string[]; principios: string[]; jugos: string[]; carnes: { id: string; nombre: string }[] },
): { ok: true; almuerzo: AlmuerzoValidado } | { ok: false; error: string } {
  if (!Number.isInteger(b.cantidad) || b.cantidad < 1 || b.cantidad > MAX_CANT_ALMUERZO)
    return { ok: false, error: `La cantidad debe estar entre 1 y ${MAX_CANT_ALMUERZO}` };
  const sopa = limpiar(b.sopa);
  if (sopa && !menu.sopas.includes(sopa)) return { ok: false, error: `La sopa "${sopa}" no está en el menú de hoy` };
  const principio = limpiar(b.principio);
  if (principio && !menu.principios.includes(principio))
    return { ok: false, error: `El principio "${principio}" no está en el menú de hoy` };
  const jugo = limpiar(b.jugo);
  if (jugo && !menu.jugos.includes(jugo)) return { ok: false, error: `El jugo "${jugo}" no está en el menú de hoy` };
  let carneNombre: string | null = null;
  if (b.carneDiaId) {
    const c = menu.carnes.find((x) => x.id === b.carneDiaId);
    if (!c) return { ok: false, error: "Esa carne ya no está en el menú de hoy" };
    carneNombre = c.nombre;
  } else if (menu.carnes.length) {
    return { ok: false, error: "Elige la carne" };
  }
  const notas = b.notas.trim();
  if (notas.length > 200) return { ok: false, error: "Las notas son demasiado largas" };
  return { ok: true, almuerzo: { sopa, principio, carneDiaId: b.carneDiaId ?? null, carneNombre, jugo, notas, cantidad: b.cantidad } };
}

/** Primer día del mes de una fecha YYYY-MM-DD. */
export function inicioDeMes(f: string): string {
  return `${f.slice(0, 7)}-01`;
}
