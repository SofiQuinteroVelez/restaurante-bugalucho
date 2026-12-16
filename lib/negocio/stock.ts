// Stock de carnes: quedan = inicial − (platos + desayunos con carne + almuerzos de cuentas),
// contando solo registros no anulados. Se calcula siempre desde los registros, nunca con un contador manual.

export type EstadoPedido = "mesa" | "pagado" | "anulado";

export type Carne = { id: string; nombre: string; inicial: number };

export type OrigenCarne = "plato" | "desayuno" | "trabajador" | "tiquetera" | "fiado";

/**
 * Un uso de carne ya guardado: un plato del día, una unidad de desayuno con carne
 * o un almuerzo de cuentas (trabajador, tiquetera o fiado). `pedidoId` es el id del registro.
 */
export type UsoCarne = {
  carneDiaId: string | null;
  pedidoId: string;
  estado: EstadoPedido | "activo";
  origen: OrigenCarne;
  cant?: number; // unidades (por defecto 1)
};

export type StockCarne = Carne & {
  vendidas: number;
  vendidasPlatos: number;
  vendidasDesayunos: number;
  vendidasTrabajador: number;
  vendidasTiquetera: number;
  vendidasFiado: number;
  quedan: number;
};

/**
 * Stock de cada carne: inicial − (platos + desayunos con esa carne) de pedidos no anulados.
 * `excluirPedidoId` ignora un pedido (el que se está editando),
 * para que sus propias líneas no cuenten dos veces.
 */
export function calcularStock(carnes: Carne[], usos: UsoCarne[], excluirPedidoId?: string): StockCarne[] {
  const por: Record<OrigenCarne, Map<string, number>> = {
    plato: new Map(),
    desayuno: new Map(),
    trabajador: new Map(),
    tiquetera: new Map(),
    fiado: new Map(),
  };
  for (const u of usos) {
    if (!u.carneDiaId || u.estado === "anulado" || u.pedidoId === excluirPedidoId) continue;
    const m = por[u.origen];
    m.set(u.carneDiaId, (m.get(u.carneDiaId) ?? 0) + (u.cant ?? 1));
  }
  return carnes.map((c) => {
    const n = (o: OrigenCarne) => por[o].get(c.id) ?? 0;
    const s = {
      vendidasPlatos: n("plato"),
      vendidasDesayunos: n("desayuno"),
      vendidasTrabajador: n("trabajador"),
      vendidasTiquetera: n("tiquetera"),
      vendidasFiado: n("fiado"),
    };
    const vendidas =
      s.vendidasPlatos + s.vendidasDesayunos + s.vendidasTrabajador + s.vendidasTiquetera + s.vendidasFiado;
    return { ...c, vendidas, ...s, quedan: c.inicial - vendidas };
  });
}

type Vendidas = Pick<StockCarne, "vendidas" | "vendidasPlatos" | "vendidasDesayunos"> &
  Partial<Pick<StockCarne, "vendidasTrabajador" | "vendidasTiquetera" | "vendidasFiado">>;

/**
 * Vendidas con su desglose por origen:
 * "8 vendidas (4 en platos, 1 en desayunos, 2 de trabajadores, 1 de tiquetera)".
 * Solo con platos: "5 vendidas".
 */
export function textoVendidas(s: Vendidas): string {
  const base = `${s.vendidas} vendida${s.vendidas === 1 ? "" : "s"}`;
  const otros = [
    [s.vendidasDesayunos, "en desayunos"],
    [s.vendidasTrabajador ?? 0, "de trabajadores"],
    [s.vendidasTiquetera ?? 0, "de tiquetera"],
    [s.vendidasFiado ?? 0, "fiados"],
  ] as const;
  if (!otros.some(([n]) => n > 0)) return base;
  const partes = [`${s.vendidasPlatos} en platos`, ...otros.filter(([n]) => n > 0).map(([n, txt]) => `${n} ${txt}`)];
  return `${base} (${partes.join(", ")})`;
}

/** Color del número grande en Cocina. */
export function colorQuedan(quedan: number): "red" | "amb" | "grn" {
  if (quedan <= 0) return "red";
  if (quedan <= 3) return "amb";
  return "grn";
}

/**
 * Cuántas quedan para la línea `indice` del borrador (plato o unidad de desayuno),
 * descontando lo que ya eligieron las otras líneas del mismo pedido.
 */
export function disponibleParaLinea(
  quedan: number,
  carneId: string,
  carnesBorrador: (string | null)[],
  indice: number,
): number {
  const otros = carnesBorrador.filter((c, i) => i !== indice && c === carneId).length;
  return quedan - otros;
}

export type Exceso = { carneId: string; nombre: string; pedidas: number; quedan: number };

/** Carnes del pedido (platos + desayunos) que piden más de lo que queda (requieren confirmación). */
export function excesosDeStock(stock: StockCarne[], carnesPedidas: (string | null)[]): Exceso[] {
  const pedidas = new Map<string, number>();
  for (const c of carnesPedidas) if (c) pedidas.set(c, (pedidas.get(c) ?? 0) + 1);
  const res: Exceso[] = [];
  for (const s of stock) {
    const n = pedidas.get(s.id) ?? 0;
    if (n > s.quedan) res.push({ carneId: s.id, nombre: s.nombre, pedidas: n, quedan: s.quedan });
  }
  return res;
}
