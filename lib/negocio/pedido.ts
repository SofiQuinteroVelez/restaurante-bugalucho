// Armado y validación de un pedido. La usa el servidor (fuente de verdad)
// y el formulario (solo para mostrar el total mientras se arma).

export type TipoItem = "desayuno" | "adicion";
export type TipoPedido = "mesa" | "domicilio";

export type BorradorPlato = {
  id?: string; // id del plato si ya existía (al editar)
  sopa: string | null;
  principio?: string | null; // opcional: pedidos anteriores a "Principio"
  carneDiaId: string | null;
  jugo: string | null;
  notas: string;
};

export type Borrador = {
  tipo?: TipoPedido; // por defecto "mesa" (pedidos anteriores a domicilios)
  mesa: string; // solo en mesa
  cliente?: string; // cliente / dirección, solo en domicilios
  platos: BorradorPlato[];
  items: Record<string, number>; // menuItemId -> cantidad
  /** Desayunos que llevan carne: menuItemId -> carne elegida por cada unidad (Calentado 1, Calentado 2…). */
  carnesItems?: Record<string, (string | null)[]>;
};

export type ItemCatalogo = { id: string; tipo: TipoItem; nombre: string; precio: number; llevaCarne: boolean };

/** Lo que el pedido tenía guardado antes de editarlo. */
export type Anterior = {
  tipo: TipoPedido;
  platos: {
    id: string;
    precio: number;
    recargo: number; // recargo de domicilio guardado en el plato (0 si era en mesa)
    sopa: string | null;
    principio: string | null;
    jugo: string | null;
  }[];
  items: {
    menuItemId: string | null;
    tipo: TipoItem;
    nombre: string;
    precio: number;
    recargo: number; // recargo de domicilio guardado por unidad (0 en mesa y en adiciones)
    carneNombre: string | null;
  }[];
};

export type Contexto = {
  precioAlmuerzo: number; // plato con sopa
  precioSinSopa: number; // plato "Sin sopa"
  recargoDomicilio: number; // recargo vigente por almuerzo y por desayuno en domicilios
  sopas: string[];
  principios: string[];
  jugos: string[];
  carnes: { id: string; nombre: string }[];
  catalogo: ItemCatalogo[]; // desayunos y adiciones activos
  anterior?: Anterior;
};

export type PlatoArmado = {
  id?: string;
  orden: number;
  sopa: string | null;
  principio: string | null;
  carneDiaId: string | null;
  carneNombre: string | null;
  jugo: string | null;
  notas: string;
  precio: number; // precio del almuerzo, sin recargo
  recargo: number; // recargo de domicilio de este plato (0 en mesa)
};

/** Un desayuno con carne se arma como una línea por unidad (cant = 1) con su carne. */
export type ItemArmado = {
  menuItemId: string;
  tipo: TipoItem;
  nombre: string;
  precio: number;
  recargo: number; // recargo de domicilio por unidad (solo desayunos en domicilio; si no, 0)
  cant: number;
  carneDiaId: string | null;
  carneNombre: string | null;
};

export type PedidoArmado = {
  tipo: TipoPedido;
  mesa: string; // vacío en domicilios
  cliente: string | null; // solo en domicilios
  platos: PlatoArmado[];
  items: ItemArmado[];
  total: number;
};

export const MAX_CANT = 99;
export const MAX_PLATOS = 50;

/** Total = platos (precio + recargo de domicilio) + desayunos (precio + recargo) × cant + adiciones. */
export function totalPedido(p: {
  platos: { precio: number; recargo?: number }[];
  items: { precio: number; recargo?: number; cant: number }[];
}): number {
  let t = 0;
  for (const x of p.platos) t += x.precio + (x.recargo ?? 0);
  for (const x of p.items) t += (x.precio + (x.recargo ?? 0)) * x.cant;
  return t;
}

/**
 * Desayunos/adiciones que se pueden elegir: los activos, más los que el pedido
 * ya tenía aunque se hayan quitado del menú (con su precio de entonces).
 */
export function catalogoParaBorrador(catalogo: ItemCatalogo[], anterior?: Anterior): ItemCatalogo[] {
  const res = [...catalogo];
  for (const a of anterior?.items ?? []) {
    if (a.menuItemId && !res.some((c) => c.id === a.menuItemId)) {
      // Ya no está en el menú: lleva carne si el pedido se la había guardado.
      const llevaCarne = anterior!.items.some((x) => x.menuItemId === a.menuItemId && x.carneNombre !== null);
      res.push({ id: a.menuItemId, tipo: a.tipo, nombre: a.nombre, precio: a.precio, llevaCarne });
    }
  }
  return res;
}

const conSopa = (sopa: string | null | undefined) => (sopa ?? "").trim() !== "";

/** Precio vigente de un plato: con sopa = precio del almuerzo; "Sin sopa" = precio sin sopa. */
export function precioSegunSopa(
  sopa: string | null | undefined,
  ctx: Pick<Contexto, "precioAlmuerzo" | "precioSinSopa">,
): number {
  return conSopa(sopa) ? ctx.precioAlmuerzo : ctx.precioSinSopa;
}

/**
 * Precio de un plato: si ya existía y no pasó de con sopa a sin sopa (o al revés),
 * conserva su precio guardado; si no, toma el precio vigente según su sopa.
 * Cambiar una sopa por otra (Ajiaco → Sancocho) no cambia el precio.
 */
function precioConAnterior(
  sopa: string | null | undefined,
  prev: { precio: number; sopa: string | null } | undefined,
  ctx: Contexto,
): number {
  if (prev && conSopa(prev.sopa) === conSopa(sopa)) return prev.precio;
  return precioSegunSopa(sopa, ctx);
}

export function precioPlato(plato: BorradorPlato, ctx: Contexto): number {
  const prev = plato.id ? ctx.anterior?.platos.find((p) => p.id === plato.id) : undefined;
  return precioConAnterior(plato.sopa, prev, ctx);
}

/**
 * Recargo de domicilio de un almuerzo o de un desayuno (las adiciones no llevan).
 * En mesa: 0. En domicilio: si el pedido ya era domicilio y la línea ya estaba, conserva
 * su recargo guardado; si es nueva o el pedido pasó de mesa a domicilio, usa el vigente.
 */
function recargoConAnterior(tipo: TipoPedido, prev: { recargo: number } | undefined, ctx: Contexto): number {
  if (tipo !== "domicilio") return 0;
  if (prev && ctx.anterior?.tipo === "domicilio") return prev.recargo;
  return ctx.recargoDomicilio;
}

export function recargoPlato(plato: BorradorPlato, tipo: TipoPedido, ctx: Contexto): number {
  const prev = plato.id ? ctx.anterior?.platos.find((p) => p.id === plato.id) : undefined;
  return recargoConAnterior(tipo, prev, ctx);
}

/**
 * Recargo por unidad de un desayuno o adición. Solo los desayunos llevan.
 * Igual que el precio, si el desayuno ya estaba en el pedido, todas sus unidades
 * conservan el recargo guardado (si el pedido ya era domicilio).
 */
export function recargoItem(item: Pick<ItemCatalogo, "id" | "tipo">, tipo: TipoPedido, ctx: Contexto): number {
  if (item.tipo !== "desayuno") return 0;
  const prev = ctx.anterior?.items.find((i) => i.menuItemId === item.id);
  return recargoConAnterior(tipo, prev, ctx);
}

/** Recargos (almuerzos y desayunos) agrupados por valor para mostrar: "Recargo domicilio: 3 x $2.000 = $6.000". */
export function lineasRecargo(p: {
  platos: { recargo?: number }[];
  items?: { recargo?: number; cant: number }[];
}): { cant: number; valor: number; total: number }[] {
  const m = new Map<number, number>();
  const sumar = (recargo: number | undefined, cant: number) => {
    if (recargo && recargo > 0) m.set(recargo, (m.get(recargo) ?? 0) + cant);
  };
  for (const x of p.platos) sumar(x.recargo, 1);
  for (const x of p.items ?? []) sumar(x.recargo, x.cant);
  return [...m].map(([valor, cant]) => ({ cant, valor, total: cant * valor }));
}

/** Total de recargos de domicilio de un pedido (almuerzos y desayunos). */
export function totalRecargos(p: {
  platos: { recargo?: number }[];
  items?: { recargo?: number; cant: number }[];
}): number {
  return lineasRecargo(p).reduce((s, r) => s + r.total, 0);
}

function precioItem(item: ItemCatalogo, ctx: Contexto): number {
  const prev = ctx.anterior?.items.find((i) => i.menuItemId === item.id);
  return prev ? prev.precio : item.precio;
}

/** Total del borrador sin validar (para mostrarlo mientras se arma). */
export function totalBorrador(b: Borrador, ctx: Contexto): number {
  const cat = catalogoParaBorrador(ctx.catalogo, ctx.anterior);
  const tipo = b.tipo ?? "mesa";
  let t = 0;
  for (const p of b.platos) t += precioPlato(p, ctx) + recargoPlato(p, tipo, ctx);
  for (const it of cat) {
    const n = b.items[it.id] ?? 0;
    if (n > 0) t += (precioItem(it, ctx) + recargoItem(it, tipo, ctx)) * n;
  }
  return t;
}

/** Ajusta la lista de carnes de un desayuno a `n` unidades (quita sobrantes o agrega vacías). */
export function ajustarCarnes(carnes: (string | null)[] | undefined, n: number): (string | null)[] {
  const res = (carnes ?? []).slice(0, Math.max(0, n));
  while (res.length < n) res.push(null);
  return res;
}

/**
 * Carne de cada línea del borrador que usa carne, en orden: primero los platos,
 * luego cada unidad de desayuno con carne (en el orden del catálogo).
 * Sirve para descontar lo que ya eligieron las otras líneas del mismo pedido.
 */
export function lineasCarne(b: Borrador, catalogo: ItemCatalogo[]): (string | null)[] {
  const res = b.platos.map((p) => p.carneDiaId);
  for (const it of catalogo) {
    const n = b.items[it.id] ?? 0;
    if (it.llevaCarne && n > 0) res.push(...ajustarCarnes(b.carnesItems?.[it.id], n));
  }
  return res;
}

const limpiar = (s: string | null | undefined) => {
  const v = (s ?? "").trim();
  return v === "" ? null : v;
};

/** Valida el borrador contra el menú del día y arma el pedido con sus precios. */
export function armarPedido(
  b: Borrador,
  ctx: Contexto,
): { ok: true; pedido: PedidoArmado } | { ok: false; error: string } {
  const tipo: TipoPedido = b.tipo ?? "mesa";
  let mesa = "";
  let cliente: string | null = null;
  if (tipo === "domicilio") {
    cliente = (b.cliente ?? "").trim();
    if (!cliente) return { ok: false, error: "Escribe el cliente / dirección del domicilio" };
    if (cliente.length > 200) return { ok: false, error: "El cliente / dirección es demasiado largo" };
  } else {
    mesa = b.mesa.trim();
    if (!mesa) return { ok: false, error: "Escribe la mesa" };
    if (mesa.length > 40) return { ok: false, error: "El nombre de la mesa es demasiado largo" };
  }
  if (b.platos.length > MAX_PLATOS) return { ok: false, error: "Demasiados platos en un pedido" };

  const idsPrevios = new Set(ctx.anterior?.platos.map((p) => p.id));
  const usados = new Set<string>();
  const platos: PlatoArmado[] = [];

  for (const [i, p] of b.platos.entries()) {
    const n = i + 1;
    const prev =
      p.id && idsPrevios.has(p.id) && !usados.has(p.id) ? ctx.anterior!.platos.find((x) => x.id === p.id) : undefined;
    if (prev) usados.add(prev.id);

    const sopa = limpiar(p.sopa);
    if (sopa && !ctx.sopas.includes(sopa) && sopa !== prev?.sopa)
      return { ok: false, error: `Plato ${n}: la sopa "${sopa}" no está en el menú de hoy` };

    // Principio: sin inventario, igual que la sopa y el jugo
    const principio = limpiar(p.principio);
    if (principio && !ctx.principios.includes(principio) && principio !== prev?.principio)
      return { ok: false, error: `Plato ${n}: el principio "${principio}" no está en el menú de hoy` };

    const jugo = limpiar(p.jugo);
    if (jugo && !ctx.jugos.includes(jugo) && jugo !== prev?.jugo)
      return { ok: false, error: `Plato ${n}: el jugo "${jugo}" no está en el menú de hoy` };

    let carneNombre: string | null = null;
    if (p.carneDiaId) {
      const c = ctx.carnes.find((x) => x.id === p.carneDiaId);
      if (!c) return { ok: false, error: `Plato ${n}: esa carne ya no está en el menú de hoy` };
      carneNombre = c.nombre;
    } else if (ctx.carnes.length) {
      return { ok: false, error: "Falta elegir la carne en algún plato" };
    }

    const notas = p.notas.trim();
    if (notas.length > 200) return { ok: false, error: `Plato ${n}: las especificaciones son demasiado largas` };

    platos.push({
      id: prev?.id,
      orden: i,
      sopa,
      principio,
      carneDiaId: p.carneDiaId ?? null,
      carneNombre,
      jugo,
      notas,
      precio: precioConAnterior(sopa, prev, ctx),
      recargo: recargoConAnterior(tipo, prev, ctx),
    });
  }

  const cat = catalogoParaBorrador(ctx.catalogo, ctx.anterior);
  const items: ItemArmado[] = [];
  for (const [id, cant] of Object.entries(b.items)) {
    if (cant === 0) continue;
    if (!Number.isInteger(cant) || cant < 0 || cant > MAX_CANT) return { ok: false, error: "Cantidad no válida" };
    const it = cat.find((c) => c.id === id);
    if (!it) return { ok: false, error: "Un desayuno o adición ya no está en el menú" };
    const base = {
      menuItemId: it.id,
      tipo: it.tipo,
      nombre: it.nombre,
      precio: precioItem(it, ctx),
      recargo: recargoItem(it, tipo, ctx),
    };
    if (it.tipo !== "desayuno" || !it.llevaCarne) {
      items.push({ ...base, cant, carneDiaId: null, carneNombre: null });
      continue;
    }
    // Desayuno con carne: una línea por unidad, cada una con su carne.
    const carnes = ajustarCarnes(b.carnesItems?.[id], cant);
    for (const [k, carneId] of carnes.entries()) {
      let carneNombre: string | null = null;
      if (carneId) {
        const c = ctx.carnes.find((x) => x.id === carneId);
        if (!c) return { ok: false, error: `${it.nombre} ${k + 1}: esa carne ya no está en el menú de hoy` };
        carneNombre = c.nombre;
      } else if (ctx.carnes.length) {
        return { ok: false, error: `Falta elegir la carne de "${it.nombre}" ${k + 1}` };
      }
      items.push({ ...base, cant: 1, carneDiaId: carneId, carneNombre });
    }
  }
  // Primero desayunos y luego adiciones, cada grupo en el orden del menú.
  // sort es estable: respeta el orden de las unidades (Calentado 1, Calentado 2…).
  const rango = (x: ItemArmado) =>
    (x.tipo === "desayuno" ? 0 : 1) * 10_000 + cat.findIndex((c) => c.id === x.menuItemId);
  items.sort((a, b2) => rango(a) - rango(b2));

  if (!platos.length && !items.length) return { ok: false, error: "El pedido está vacío" };

  const pedido: PedidoArmado = { tipo, mesa, cliente, platos, items, total: 0 };
  pedido.total = totalPedido(pedido);
  return { ok: true, pedido };
}

/** "Mesa 5" o "Domicilio · Calle 10 #5-20". */
export function etiquetaPedido(p: { tipo?: TipoPedido; mesa: string; cliente?: string | null }): string {
  return p.tipo === "domicilio" ? `Domicilio · ${p.cliente ?? ""}` : `Mesa ${p.mesa}`;
}
