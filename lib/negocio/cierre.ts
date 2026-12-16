// Cobro y cierre de caja. Las ventas cuentan por la fecha de pago.

export type MetodoPago = "efectivo" | "qr";

/** Vuelto o faltante al cobrar en efectivo. Sin valor recibido -> null. */
export function vuelto(total: number, recibido: number | null): { tipo: "vuelto" | "faltan"; monto: number } | null {
  if (!recibido || recibido <= 0) return null;
  return recibido >= total ? { tipo: "vuelto", monto: recibido - total } : { tipo: "faltan", monto: total - recibido };
}

export type Ventas = { ef: number; qr: number; total: number; nEf: number; nQr: number };

/** Totales por método de los pedidos pagados (ya filtrados por fecha de pago). */
export function resumenVentas(pagados: { total: number; metodoPago: MetodoPago | null }[]): Ventas {
  const v: Ventas = { ef: 0, qr: 0, total: 0, nEf: 0, nQr: 0 };
  for (const p of pagados) {
    if (p.metodoPago === "qr") {
      v.qr += p.total;
      v.nQr++;
    } else {
      v.ef += p.total;
      v.nEf++;
    }
  }
  v.total = v.ef + v.qr;
  return v;
}

export type TipoGasto = "diario" | "semanal";

export function totalesGastos(gastos: { monto: number; tipo: TipoGasto }[]): { gD: number; gS: number; total: number } {
  let gD = 0;
  let gS = 0;
  for (const g of gastos) {
    if (g.tipo === "semanal") gS += g.monto;
    else gD += g.monto;
  }
  return { gD, gS, total: gD + gS };
}

export type Cierre = Ventas & {
  gD: number;
  gS: number;
  gastos: number;
  cuentasEf: number; // tiqueteras y pagos de cuentas en efectivo
  cuentasQr: number; // tiqueteras y pagos de cuentas por QR
  esperado: number; // efectivo que debe haber
  qrTotal: number; // QR de pedidos + QR de cuentas
  ingresos: number; // total ventas de pedidos + tiqueteras y pagos de cuentas
};

/**
 * Efectivo que debe haber = ventas en efectivo de pedidos + efectivo de tiqueteras y pagos de cuentas
 * − gastos diarios − gastos semanales (solo si `semanalesEnCierre`).
 * Total en QR = QR de pedidos + QR de tiqueteras y pagos de cuentas.
 * Los almuerzos fiados no son ingreso hasta que se pagan; los de trabajadores y tiquetera, nunca.
 */
export function calcularCierre(
  pagados: { total: number; metodoPago: MetodoPago | null }[],
  gastosDelDia: { monto: number; tipo: TipoGasto }[],
  semanalesEnCierre: boolean,
  cuentas: { ef: number; qr: number } = { ef: 0, qr: 0 },
): Cierre {
  const v = resumenVentas(pagados);
  const { gD, gS } = totalesGastos(gastosDelDia);
  const gastos = gD + (semanalesEnCierre ? gS : 0);
  return {
    ...v,
    gD,
    gS,
    gastos,
    cuentasEf: cuentas.ef,
    cuentasQr: cuentas.qr,
    esperado: v.ef + cuentas.ef - gastos,
    qrTotal: v.qr + cuentas.qr,
    ingresos: v.total + cuentas.ef + cuentas.qr,
  };
}

export type Domicilios = { n: number; total: number; recargos: number };

/** Cuánto de lo pagado corresponde a domicilios: cantidad, total cobrado y total de recargos. */
export function resumenDomicilios(
  pagados: {
    tipo: "mesa" | "domicilio";
    total: number;
    platos: { recargo: number }[];
    desayunos?: { recargo: number; cant: number }[];
  }[],
): Domicilios {
  const d: Domicilios = { n: 0, total: 0, recargos: 0 };
  for (const p of pagados) {
    if (p.tipo !== "domicilio") continue;
    d.n++;
    d.total += p.total;
    for (const x of p.platos) d.recargos += x.recargo;
    for (const x of p.desayunos ?? []) d.recargos += x.recargo * x.cant;
  }
  return d;
}
