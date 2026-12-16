import { describe, expect, it } from "vitest";
import { calcularCierre } from "./cierre";
import {
  asignarTiqueteras,
  deudaDe,
  estadoDeCuenta,
  estadoTiqueteras,
  ingresosCuentas,
  precioAlmuerzoCuenta,
  puedeAnularTiquetera,
  restantesTotal,
  resumenAlmuerzos,
  validarAlmuerzo,
  validarPago,
  type AlmuerzoReg,
  type MovimientoBase,
  type TiqueteraReg,
} from "./cuentas";
import { calcularStock, textoVendidas, type UsoCarne } from "./stock";

const menu = { precioAlmuerzo: 15000, precioSinSopa: 16000, recargoDomicilio: 2000 };

const tiq = (id: string, cantidad = 10, extra: Partial<TiqueteraReg> = {}): TiqueteraReg => ({
  id,
  personaId: "p1",
  cantidad,
  precio: 160000,
  metodoPago: "efectivo",
  fecha: "2026-12-01",
  estado: "activo",
  ...extra,
});

const alm = (extra: Partial<AlmuerzoReg>): AlmuerzoReg => ({
  id: Math.random().toString(),
  personaId: "p1",
  tiqueteraId: null,
  tipo: "fiado",
  fecha: "2026-12-15",
  precio: 0,
  precioReferencia: 15000,
  cantidad: 1,
  estado: "activo",
  ...extra,
});

describe("precio de almuerzos de cuentas", () => {
  it("trabajador: no genera deuda ni ingreso (precio 0), guarda el valor de referencia", () => {
    expect(precioAlmuerzoCuenta("trabajador", "Ajiaco", menu)).toEqual({ precio: 0, precioReferencia: 15000 });
    expect(precioAlmuerzoCuenta("trabajador", null, menu)).toEqual({ precio: 0, precioReferencia: 16000 });
  });

  it("tiquetera: no cobra nada al consumir", () => {
    expect(precioAlmuerzoCuenta("tiquetera", "Ajiaco", menu).precio).toBe(0);
  });

  it("fiado: con sopa o sin sopa según el menú, nunca con recargo de domicilio", () => {
    expect(precioAlmuerzoCuenta("fiado", "Ajiaco", menu).precio).toBe(15000);
    expect(precioAlmuerzoCuenta("fiado", "  ", menu).precio).toBe(16000);
    for (const t of ["trabajador", "tiquetera", "fiado"] as const) {
      const r = precioAlmuerzoCuenta(t, "Ajiaco", menu);
      expect(r.precio).not.toBe(15000 + menu.recargoDomicilio);
      expect(r.precioReferencia).toBe(15000);
    }
  });
});

describe("tiqueteras", () => {
  it("consumir descuenta 1 almuerzo y no es ingreso", () => {
    const antes = estadoTiqueteras([tiq("t1")], []);
    const despues = estadoTiqueteras([tiq("t1")], [alm({ tipo: "tiquetera", tiqueteraId: "t1" })]);
    expect(antes[0].restantes).toBe(10);
    expect(despues[0]).toMatchObject({ usados: 1, restantes: 9 });
    // El consumo no aparece en los ingresos del día; solo la venta (si es de ese día).
    expect(ingresosCuentas([], []).total).toBe(0);
  });

  it("se descuenta primero de la más antigua y se reparte entre varias", () => {
    const estados = estadoTiqueteras([tiq("vieja", 10), tiq("nueva", 10)], [alm({ tipo: "tiquetera", tiqueteraId: "vieja", cantidad: 9 })]);
    expect(restantesTotal(estados)).toBe(11);
    expect(asignarTiqueteras(estados, 1)).toEqual({ ok: true, partes: [{ tiqueteraId: "vieja", cantidad: 1 }] });
    expect(asignarTiqueteras(estados, 3)).toEqual({
      ok: true,
      partes: [
        { tiqueteraId: "vieja", cantidad: 1 },
        { tiqueteraId: "nueva", cantidad: 2 },
      ],
    });
  });

  it("tiquetera agotada bloquea registrar el almuerzo", () => {
    const estados = estadoTiqueteras([tiq("t1", 10)], [alm({ tipo: "tiquetera", tiqueteraId: "t1", cantidad: 10 })]);
    const r = asignarTiqueteras(estados, 1);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/no tiene almuerzos disponibles/);
    expect(asignarTiqueteras([], 1).ok).toBe(false);
  });

  it("no alcanza para la cantidad pedida", () => {
    const estados = estadoTiqueteras([tiq("t1", 10)], [alm({ tipo: "tiquetera", tiqueteraId: "t1", cantidad: 8 })]);
    const r = asignarTiqueteras(estados, 3);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Solo quedan 2 almuerzos/);
  });

  it("anular un almuerzo lo devuelve a la tiquetera", () => {
    const a = alm({ tipo: "tiquetera", tiqueteraId: "t1", cantidad: 10 });
    expect(estadoTiqueteras([tiq("t1")], [a])[0].restantes).toBe(0);
    expect(estadoTiqueteras([tiq("t1")], [{ ...a, estado: "anulado" }])[0].restantes).toBe(10);
  });

  it("solo se anula la venta si no se ha usado ningún almuerzo", () => {
    const [sinUso] = estadoTiqueteras([tiq("t1")], []);
    const [usada] = estadoTiqueteras([tiq("t1")], [alm({ tipo: "tiquetera", tiqueteraId: "t1" })]);
    const [conAnulado] = estadoTiqueteras([tiq("t1")], [alm({ tipo: "tiquetera", tiqueteraId: "t1", estado: "anulado" })]);
    expect(puedeAnularTiquetera(sinUso)).toBe(true);
    expect(puedeAnularTiquetera(usada)).toBe(false);
    expect(puedeAnularTiquetera(conAnulado)).toBe(true);
  });

  it("las tiqueteras anuladas no cuentan", () => {
    expect(estadoTiqueteras([tiq("t1", 10, { estado: "anulado" })], [])).toEqual([]);
  });
});

describe("venta de tiquetera e ingresos", () => {
  it("la venta suma al ingreso en efectivo o QR según el método", () => {
    const r = ingresosCuentas(
      [tiq("a", 10, { metodoPago: "efectivo" }), tiq("b", 10, { metodoPago: "qr", precio: 150000 }), tiq("c", 10, { estado: "anulado" })],
      [],
    );
    expect(r).toEqual({ ef: 160000, qr: 150000, total: 310000, nTiqueteras: 2, nPagos: 0 });
  });
});

describe("fiado", () => {
  it("el almuerzo fiado suma a la deuda y el pago la baja", () => {
    const almuerzos = [alm({ precio: 15000 }), alm({ precio: 16000, cantidad: 2 })];
    expect(deudaDe(almuerzos, [])).toBe(47000);
    expect(deudaDe(almuerzos, [{ monto: 20000, estado: "activo" }])).toBe(27000);
    // Pago anulado no cuenta; almuerzo anulado baja la deuda.
    expect(deudaDe([almuerzos[0], { ...almuerzos[1], estado: "anulado" }], [{ monto: 5000, estado: "anulado" }])).toBe(15000);
  });

  it("los almuerzos de trabajador y tiquetera no generan deuda", () => {
    expect(deudaDe([alm({ tipo: "trabajador" }), alm({ tipo: "tiquetera", tiqueteraId: "t1" })], [])).toBe(0);
  });

  it("no se puede pagar más de lo que se debe", () => {
    expect(validarPago(10000, 15000)).toBeNull();
    expect(validarPago(15000, 15000)).toBeNull();
    expect(validarPago(16000, 15000)).toMatch(/no puede ser mayor/);
    expect(validarPago(0, 15000)).toMatch(/mayor que 0/);
    expect(validarPago(1000, 0)).toMatch(/no tiene deuda/);
  });

  it("el fiado no es ingreso hasta que se paga", () => {
    expect(ingresosCuentas([], []).total).toBe(0);
    const r = ingresosCuentas([], [{ monto: 15000, metodoPago: "qr", estado: "activo" }]);
    expect(r).toMatchObject({ qr: 15000, ef: 0, nPagos: 1 });
  });
});

describe("cierre con cuentas", () => {
  const pagados = [
    { total: 30000, metodoPago: "efectivo" as const },
    { total: 15000, metodoPago: "qr" as const },
  ];
  const gastos = [{ monto: 5000, tipo: "diario" as const }];

  it("suma tiqueteras y pagos de cuentas en efectivo y QR por separado", () => {
    const cuentas = ingresosCuentas(
      [tiq("a", 10, { metodoPago: "efectivo" })],
      [{ monto: 20000, metodoPago: "qr", estado: "activo" }, { monto: 10000, metodoPago: "efectivo", estado: "activo" }],
    );
    const c = calcularCierre(pagados, gastos, true, cuentas);
    expect(c).toMatchObject({
      ef: 30000,
      qr: 15000,
      total: 45000, // ventas de pedidos, sin cuentas
      cuentasEf: 170000,
      cuentasQr: 20000,
      esperado: 30000 + 170000 - 5000,
      qrTotal: 35000,
      ingresos: 45000 + 190000,
    });
  });

  it("sin cuentas el cierre queda igual que antes", () => {
    const c = calcularCierre(pagados, gastos, true);
    expect(c).toMatchObject({ esperado: 25000, qrTotal: 15000, ingresos: 45000, cuentasEf: 0, cuentasQr: 0 });
  });

  it("los almuerzos fiados del día no entran al efectivo ni al QR", () => {
    const fiados = resumenAlmuerzos([alm({ precio: 15000 }), alm({ precio: 16000 })]);
    expect(fiados.fiado).toEqual({ n: 2, valor: 31000 });
    const c = calcularCierre(pagados, gastos, true, ingresosCuentas([], []));
    expect(c.esperado).toBe(25000);
    expect(c.qrTotal).toBe(15000);
  });

  it("resumen del día: trabajadores (con costo informativo), tiquetera y fiados", () => {
    const r = resumenAlmuerzos([
      alm({ tipo: "trabajador", precioReferencia: 15000, cantidad: 2 }),
      alm({ tipo: "tiquetera", tiqueteraId: "t1" }),
      alm({ tipo: "fiado", precio: 16000 }),
      alm({ tipo: "fiado", precio: 15000, estado: "anulado" }),
    ]);
    expect(r).toEqual({ trabajador: { n: 2, valor: 30000 }, tiquetera: { n: 1 }, fiado: { n: 1, valor: 16000 } });
  });
});

describe("carnes con almuerzos de cuentas", () => {
  const carnes = [{ id: "c1", nombre: "Res", inicial: 10 }];
  const uso = (origen: UsoCarne["origen"], extra: Partial<UsoCarne> = {}): UsoCarne => ({
    carneDiaId: "c1",
    pedidoId: Math.random().toString(),
    estado: "activo",
    origen,
    ...extra,
  });

  it("el almuerzo de trabajador descuenta carne aunque no genere deuda ni ingreso", () => {
    const [s] = calcularStock(carnes, [uso("trabajador")]);
    expect(s).toMatchObject({ vendidas: 1, vendidasTrabajador: 1, quedan: 9 });
  });

  it("cuenta la cantidad y separa por origen", () => {
    const [s] = calcularStock(carnes, [
      uso("plato", { estado: "pagado" }),
      uso("trabajador", { cant: 2 }),
      uso("tiquetera"),
      uso("fiado"),
    ]);
    expect(s).toMatchObject({ vendidas: 5, quedan: 5, vendidasTrabajador: 2, vendidasTiquetera: 1, vendidasFiado: 1 });
    expect(textoVendidas(s)).toBe("5 vendidas (1 en platos, 2 de trabajadores, 1 de tiquetera, 1 fiados)");
  });

  it("anular el almuerzo devuelve la carne", () => {
    const [s] = calcularStock(carnes, [uso("tiquetera", { estado: "anulado" }), uso("fiado", { estado: "anulado", cant: 3 })]);
    expect(s).toMatchObject({ vendidas: 0, quedan: 10 });
  });
});

describe("validar almuerzo contra el menú de hoy", () => {
  const m = { sopas: ["Ajiaco"], principios: ["Fríjoles"], jugos: ["Mora"], carnes: [{ id: "c1", nombre: "Res" }] };
  const b = { sopa: "Ajiaco", principio: "Fríjoles", carneDiaId: "c1", jugo: "Mora", notas: " sin sal ", cantidad: 1 };

  it("acepta opciones del menú y guarda el nombre de la carne", () => {
    expect(validarAlmuerzo(b, m)).toEqual({ ok: true, almuerzo: { ...b, notas: "sin sal", carneNombre: "Res" } });
  });

  it("rechaza opciones que no están en el menú, carne faltante y cantidades fuera de rango", () => {
    expect(validarAlmuerzo({ ...b, sopa: "Sancocho" }, m).ok).toBe(false);
    expect(validarAlmuerzo({ ...b, carneDiaId: null }, m)).toEqual({ ok: false, error: "Elige la carne" });
    expect(validarAlmuerzo({ ...b, carneDiaId: "otra" }, m).ok).toBe(false);
    expect(validarAlmuerzo({ ...b, cantidad: 0 }, m).ok).toBe(false);
    expect(validarAlmuerzo({ ...b, cantidad: 21 }, m).ok).toBe(false);
  });

  it("sin carnes registradas el almuerzo va sin carne", () => {
    expect(validarAlmuerzo({ ...b, carneDiaId: null }, { ...m, carnes: [] })).toMatchObject({ ok: true, almuerzo: { carneNombre: null } });
  });
});

describe("estado de cuenta", () => {
  const mov = (extra: Partial<MovimientoBase>): MovimientoBase => ({
    id: Math.random().toString(),
    clase: "almuerzo",
    fecha: "2026-12-15",
    orden: 0,
    estado: "activo",
    deuda: 0,
    almuerzos: 0,
    ...extra,
  });

  it("ordena por fecha y hora y lleva el saldo; los anulados no cambian el saldo", () => {
    const r = estadoDeCuenta([
      mov({ id: "pago", clase: "pago", fecha: "2026-12-15", orden: 2, deuda: -10000 }),
      mov({ id: "a1", fecha: "2026-12-14", orden: 9, deuda: 15000 }),
      mov({ id: "anulado", fecha: "2026-12-15", orden: 1, deuda: 15000, estado: "anulado" }),
      mov({ id: "a2", fecha: "2026-12-15", orden: 3, deuda: 16000 }),
    ]);
    expect(r.map((x) => [x.id, x.saldoDeuda])).toEqual([
      ["a1", 15000],
      ["anulado", 15000],
      ["pago", 5000],
      ["a2", 21000],
    ]);
  });

  it("tiquetera: venta suma almuerzos y consumo resta", () => {
    const r = estadoDeCuenta([
      mov({ clase: "tiquetera", orden: 1, almuerzos: 10 }),
      mov({ orden: 2, almuerzos: -1 }),
      mov({ orden: 3, almuerzos: -2 }),
    ]);
    expect(r.at(-1)?.saldoAlmuerzos).toBe(7);
  });
});
