import { describe, expect, it } from "vitest";
import { calcularCierre, resumenDomicilios, resumenVentas, totalesGastos, vuelto } from "./cierre";

const pagados = [
  { total: 30000, metodoPago: "efectivo" as const },
  { total: 15000, metodoPago: "qr" as const },
  { total: 20000, metodoPago: "efectivo" as const },
];
const gastos = [
  { monto: 5000, tipo: "diario" as const },
  { monto: 3000, tipo: "diario" as const },
  { monto: 10000, tipo: "semanal" as const },
];

describe("cierre de caja", () => {
  it("efectivo esperado = ventas en efectivo − gastos (con semanales)", () => {
    const c = calcularCierre(pagados, gastos, true);
    expect(c).toMatchObject({
      ef: 50000,
      qr: 15000,
      total: 65000,
      nEf: 2,
      nQr: 1,
      gD: 8000,
      gS: 10000,
      gastos: 18000,
      esperado: 32000,
    });
  });

  it("sin descontar semanales", () => {
    const c = calcularCierre(pagados, gastos, false);
    expect(c.gastos).toBe(8000);
    expect(c.esperado).toBe(42000);
    expect(c.gS).toBe(10000);
  });

  it("el QR no entra al efectivo esperado", () => {
    expect(calcularCierre([{ total: 50000, metodoPago: "qr" }], [], true).esperado).toBe(0);
  });

  it("puede dar negativo si los gastos superan el efectivo", () => {
    expect(calcularCierre([], gastos, true).esperado).toBe(-18000);
  });

  it("resumen y gastos vacíos dan cero", () => {
    expect(resumenVentas([])).toEqual({ ef: 0, qr: 0, total: 0, nEf: 0, nQr: 0 });
    expect(totalesGastos([])).toEqual({ gD: 0, gS: 0, total: 0 });
  });
});

describe("vuelto", () => {
  it("calcula vuelto o faltante", () => {
    expect(vuelto(32000, 50000)).toEqual({ tipo: "vuelto", monto: 18000 });
    expect(vuelto(32000, 32000)).toEqual({ tipo: "vuelto", monto: 0 });
    expect(vuelto(32000, 20000)).toEqual({ tipo: "faltan", monto: 12000 });
  });
  it("sin valor recibido no muestra nada", () => {
    expect(vuelto(32000, null)).toBeNull();
    expect(vuelto(32000, 0)).toBeNull();
  });
});

describe("domicilios en Pagados y Cierre", () => {
  it("cuenta domicilios, su total y los recargos", () => {
    const d = resumenDomicilios([
      { tipo: "mesa", total: 15000, platos: [{ recargo: 0 }] },
      { tipo: "domicilio", total: 35000, platos: [{ recargo: 2000 }, { recargo: 2000 }] },
      { tipo: "domicilio", total: 9000, platos: [] },
    ]);
    expect(d).toEqual({ n: 2, total: 44000, recargos: 4000 });
  });

  it("suma también los recargos de los desayunos (por unidad)", () => {
    const d = resumenDomicilios([
      {
        tipo: "domicilio",
        total: 39000,
        platos: [{ recargo: 2000 }],
        desayunos: [{ recargo: 2000, cant: 2 }, { recargo: 0, cant: 1 }],
      },
      { tipo: "mesa", total: 9000, platos: [], desayunos: [{ recargo: 0, cant: 1 }] },
    ]);
    expect(d).toEqual({ n: 1, total: 39000, recargos: 6000 });
  });
});
