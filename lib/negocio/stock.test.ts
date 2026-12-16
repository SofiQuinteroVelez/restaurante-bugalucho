import { describe, expect, it } from "vitest";
import { calcularStock, colorQuedan, disponibleParaLinea, excesosDeStock, textoVendidas, type UsoCarne } from "./stock";

const carnes = [
  { id: "pollo", nombre: "Pollo", inicial: 10 },
  { id: "res", nombre: "Res", inicial: 3 },
];

const plato = (carneDiaId: string, pedidoId: string, estado: UsoCarne["estado"] = "mesa"): UsoCarne => ({
  carneDiaId,
  pedidoId,
  estado,
  origen: "plato",
});
const desayuno = (carneDiaId: string, pedidoId: string, estado: UsoCarne["estado"] = "mesa"): UsoCarne => ({
  carneDiaId,
  pedidoId,
  estado,
  origen: "desayuno",
});

describe("stock de carnes", () => {
  it("quedan = inicial − platos vendidos", () => {
    const s = calcularStock(carnes, [plato("pollo", "a"), plato("pollo", "b", "pagado"), plato("res", "b", "pagado")]);
    expect(s).toEqual([
      { id: "pollo", nombre: "Pollo", inicial: 10, vendidas: 2, vendidasPlatos: 2, vendidasDesayunos: 0, vendidasTrabajador: 0, vendidasTiquetera: 0, vendidasFiado: 0, quedan: 8 },
      { id: "res", nombre: "Res", inicial: 3, vendidas: 1, vendidasPlatos: 1, vendidasDesayunos: 0, vendidasTrabajador: 0, vendidasTiquetera: 0, vendidasFiado: 0, quedan: 2 },
    ]);
  });

  it("anular un pedido devuelve la carne al inventario", () => {
    const antes = calcularStock(carnes, [plato("res", "a"), plato("res", "a")]);
    expect(antes[1].quedan).toBe(1);
    const despues = calcularStock(carnes, [plato("res", "a", "anulado"), plato("res", "a", "anulado")]);
    expect(despues[1].quedan).toBe(3);
    expect(despues[1].vendidas).toBe(0);
  });

  it("cambiar la cantidad inicial recalcula lo que queda", () => {
    const platos = [plato("res", "a"), plato("res", "b")];
    expect(calcularStock(carnes, platos)[1].quedan).toBe(1);
    expect(calcularStock([{ ...carnes[1], inicial: 5 }], platos)[0].quedan).toBe(3);
  });

  it("puede quedar negativo si se vendió de más (con confirmación)", () => {
    const s = calcularStock(carnes, [plato("res", "a"), plato("res", "a"), plato("res", "a"), plato("res", "b")]);
    expect(s[1].quedan).toBe(-1);
  });

  it("excluye el pedido que se está editando", () => {
    const platos = [plato("res", "a"), plato("res", "a"), plato("res", "b")];
    expect(calcularStock(carnes, platos, "a")[1].quedan).toBe(2);
  });

  it("ignora platos sin carne y carnes de otros días", () => {
    const s = calcularStock(carnes, [
      { carneDiaId: null, pedidoId: "a", estado: "mesa", origen: "plato" },
      plato("otra", "a"),
    ]);
    expect(s.map((x) => x.vendidas)).toEqual([0, 0]);
  });

  it("color: verde, ámbar con 3 o menos, rojo en 0", () => {
    expect(colorQuedan(4)).toBe("grn");
    expect(colorQuedan(3)).toBe("amb");
    expect(colorQuedan(1)).toBe("amb");
    expect(colorQuedan(0)).toBe("red");
    expect(colorQuedan(-2)).toBe("red");
  });

  it("en el formulario descuenta los otros platos del mismo pedido", () => {
    const borrador = ["res", "res", "pollo", null];
    expect(disponibleParaLinea(3, "res", borrador, 0)).toBe(2);
    expect(disponibleParaLinea(3, "res", borrador, 3)).toBe(1);
    expect(disponibleParaLinea(10, "pollo", borrador, 2)).toBe(10);
  });

  it("detecta cuando se pide más de lo que queda", () => {
    const s = calcularStock(carnes, [plato("res", "x"), plato("res", "x")]); // quedan 1 de res
    expect(excesosDeStock(s, ["res"])).toEqual([]);
    expect(excesosDeStock(s, ["res", "res", "pollo"])).toEqual([
      { carneId: "res", nombre: "Res", pedidas: 2, quedan: 1 },
    ]);
  });
});

describe("desayunos con carne", () => {
  it("un desayuno con carne descuenta del inventario", () => {
    const s = calcularStock(carnes, [desayuno("res", "a")]);
    expect(s[1]).toMatchObject({ vendidas: 1, vendidasPlatos: 0, vendidasDesayunos: 1, quedan: 2 });
  });

  it("vendidas = platos + desayunos", () => {
    const s = calcularStock(carnes, [
      plato("pollo", "a"),
      plato("pollo", "a"),
      plato("pollo", "b", "pagado"),
      plato("pollo", "c"),
      desayuno("pollo", "c"),
    ]);
    expect(s[0]).toMatchObject({ vendidas: 5, vendidasPlatos: 4, vendidasDesayunos: 1, quedan: 5 });
    expect(textoVendidas(s[0])).toBe("5 vendidas (4 en platos, 1 en desayunos)");
    expect(textoVendidas(s[1])).toBe("0 vendidas");
  });

  it("anular devuelve también la carne de los desayunos", () => {
    const usos = [plato("res", "a"), desayuno("res", "a"), desayuno("res", "b")];
    expect(calcularStock(carnes, usos)[1].quedan).toBe(0);
    const anulado = usos.map((u) => (u.pedidoId === "a" ? { ...u, estado: "anulado" as const } : u));
    expect(calcularStock(carnes, anulado)[1]).toMatchObject({ quedan: 2, vendidasPlatos: 0, vendidasDesayunos: 1 });
  });

  it("reabrir (pagado → mesa) no cambia el stock", () => {
    const pagado = [desayuno("res", "a", "pagado")];
    const enMesa = [desayuno("res", "a", "mesa")];
    expect(calcularStock(carnes, pagado)[1].quedan).toBe(calcularStock(carnes, enMesa)[1].quedan);
  });

  it("al editar se excluyen los desayunos del propio pedido", () => {
    const usos = [desayuno("res", "a"), desayuno("res", "a"), plato("res", "b")];
    expect(calcularStock(carnes, usos, "a")[1].quedan).toBe(2);
  });

  it("en el formulario las unidades de desayuno descuentan junto con los platos", () => {
    // Línea 0: plato con res; líneas 1 y 2: dos calentados con carne
    const lineas = ["res", "res", null];
    expect(disponibleParaLinea(3, "res", lineas, 2)).toBe(1);
    expect(disponibleParaLinea(3, "res", lineas, 0)).toBe(2);
  });

  it("confirmación cuenta platos y desayunos del mismo pedido", () => {
    const s = calcularStock(carnes, [plato("res", "x")]); // quedan 2 de res
    expect(excesosDeStock(s, ["res", "res"])).toEqual([]);
    expect(excesosDeStock(s, ["res", "res", "res"])).toEqual([
      { carneId: "res", nombre: "Res", pedidas: 3, quedan: 2 },
    ]);
  });
});
