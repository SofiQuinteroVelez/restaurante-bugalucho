// Stock de carnes: quedan = inicial − (platos + desayunos con carne) de pedidos no anulados.
// Se calcula siempre desde los pedidos, nunca con un contador manual.

export type EstadoPedido = "mesa" | "pagado" | "anulado";

export type Carne = { id: string; nombre: string; inicial: number };

/** Un uso de carne ya guardado: un plato del día o una unidad de desayuno con carne. */
export type UsoCarne = {
  carneDiaId: string | null;
  pedidoId: string;
  estado: EstadoPedido;
  origen: "plato" | "desayuno";
};

export type StockCarne = Carne & {
  vendidas: number;
  vendidasPlatos: number;
  vendidasDesayunos: number;
  quedan: number;
};

/**
 * Stock de cada carne: inicial − (platos + desayunos con esa carne) de pedidos no anulados.
 * `excluirPedidoId` ignora un pedido (el que se está editando),
 * para que sus propias líneas no cuenten dos veces.
 */
export function calcularStock(carnes: Carne[], usos: UsoCarne[], excluirPedidoId?: string): StockCarne[] {
  const platos = new Map<string, number>();
  const desayunos = new Map<string, number>();
  for (const u of usos) {
    if (!u.carneDiaId || u.estado === "anulado" || u.pedidoId === excluirPedidoId) continue;
    const m = u.origen === "desayuno" ? desayunos : platos;
    m.set(u.carneDiaId, (m.get(u.carneDiaId) ?? 0) + 1);
  }
  return carnes.map((c) => {
    const vendidasPlatos = platos.get(c.id) ?? 0;
    const vendidasDesayunos = desayunos.get(c.id) ?? 0;
    const vendidas = vendidasPlatos + vendidasDesayunos;
    return { ...c, vendidas, vendidasPlatos, vendidasDesayunos, quedan: c.inicial - vendidas };
  });
}

/** "5 vendidas (4 en platos, 1 en desayunos)"; sin desayunos: "5 vendidas". */
export function textoVendidas(s: Pick<StockCarne, "vendidas" | "vendidasPlatos" | "vendidasDesayunos">): string {
  const base = `${s.vendidas} vendida${s.vendidas === 1 ? "" : "s"}`;
  return s.vendidasDesayunos ? `${base} (${s.vendidasPlatos} en platos, ${s.vendidasDesayunos} en desayunos)` : base;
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
