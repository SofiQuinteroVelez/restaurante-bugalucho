import { describe, expect, it } from "vitest";
import {
  ajustarCarnes,
  armarPedido,
  etiquetaPedido,
  lineasCarne,
  lineasRecargo,
  precioPlato,
  totalBorrador,
  totalPedido,
  totalRecargos,
  type Anterior,
  type Borrador,
  type Contexto,
} from "./pedido";

const ctx: Contexto = {
  precioAlmuerzo: 15000,
  precioSinSopa: 16000,
  recargoDomicilio: 2000,
  sopas: ["Ajiaco", "Sancocho"],
  principios: ["Frijoles", "Lentejas"],
  jugos: ["Mora", "Lulo"],
  carnes: [
    { id: "pollo", nombre: "Pollo" },
    { id: "res", nombre: "Res" },
  ],
  catalogo: [
    { id: "d1", tipo: "desayuno", nombre: "Calentado", precio: 9000, llevaCarne: false },
    { id: "a1", tipo: "adicion", nombre: "Huevo", precio: 2500, llevaCarne: false },
  ],
};

const plato = (carneDiaId: string | null, extra: Partial<Borrador["platos"][number]> = {}) => ({
  sopa: null,
  carneDiaId,
  jugo: null,
  notas: "",
  ...extra,
});

describe("total del pedido", () => {
  it("platos × precio del almuerzo + desayunos + adiciones", () => {
    const r = armarPedido(
      {
        mesa: "5",
        platos: [plato("pollo", { sopa: "Ajiaco" }), plato("res", { sopa: "Ajiaco" })],
        items: { d1: 1, a1: 2 },
      },
      ctx,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.pedido.total).toBe(2 * 15000 + 9000 + 2 * 2500);
    expect(r.pedido.items.map((i) => [i.nombre, i.cant])).toEqual([
      ["Calentado", 1],
      ["Huevo", 2],
    ]);
  });

  it("totalPedido suma precios guardados", () => {
    expect(totalPedido({ platos: [{ precio: 14000 }, { precio: 15000 }], items: [{ precio: 2000, cant: 3 }] })).toBe(
      35000,
    );
  });

  it("el total del formulario coincide con el del servidor", () => {
    const b: Borrador = { mesa: "1", platos: [plato("pollo")], items: { a1: 3 } };
    const r = armarPedido(b, ctx);
    expect(r.ok && r.pedido.total).toBe(totalBorrador(b, ctx));
  });

  it("guarda el nombre de la carne, sopa, jugo y notas", () => {
    const r = armarPedido(
      { mesa: " 7 ", platos: [plato("res", { sopa: "Ajiaco", jugo: "Mora", notas: " sin ensalada " })], items: {} },
      ctx,
    );
    expect(r.ok && r.pedido).toMatchObject({
      mesa: "7",
      platos: [
        { sopa: "Ajiaco", carneDiaId: "res", carneNombre: "Res", jugo: "Mora", notas: "sin ensalada", precio: 15000 },
      ],
    });
  });
});

describe("validación", () => {
  const err = (b: Borrador, c: Contexto = ctx) => {
    const r = armarPedido(b, c);
    return r.ok ? null : r.error;
  };
  it("exige mesa", () => expect(err({ mesa: "  ", platos: [plato("pollo")], items: {} })).toBe("Escribe la mesa"));
  it("no permite pedido vacío", () =>
    expect(err({ mesa: "1", platos: [], items: { d1: 0 } })).toBe("El pedido está vacío"));
  it("exige carne si hay carnes del día", () =>
    expect(err({ mesa: "1", platos: [plato(null)], items: {} })).toBe("Falta elegir la carne en algún plato"));
  it("sin carnes del día el plato puede ir sin carne", () =>
    expect(err({ mesa: "1", platos: [plato(null)], items: {} }, { ...ctx, carnes: [] })).toBeNull());
  it("rechaza carne, sopa o jugo que no son del menú", () => {
    expect(err({ mesa: "1", platos: [plato("cerdo")], items: {} })).toMatch(/carne/);
    expect(err({ mesa: "1", platos: [plato("pollo", { sopa: "Mondongo" })], items: {} })).toMatch(/sopa/);
    expect(err({ mesa: "1", platos: [plato("pollo", { jugo: "Uva" })], items: {} })).toMatch(/jugo/);
  });
  it("rechaza ítems que no existen o cantidades inválidas", () => {
    expect(err({ mesa: "1", platos: [], items: { x: 1 } })).toMatch(/ya no está/);
    expect(err({ mesa: "1", platos: [], items: { d1: 1.5 } })).toBe("Cantidad no válida");
    expect(err({ mesa: "1", platos: [], items: { d1: -1 } })).toBe("Cantidad no válida");
  });
});

describe("editar un pedido recalcula con precios guardados", () => {
  const anterior = {
    tipo: "mesa" as const,
    platos: [{ id: "p1", precio: 12000, recargo: 0, sopa: "Mondongo", principio: "Garbanzos", jugo: null }],
    items: [
      { menuItemId: "d1", tipo: "desayuno" as const, nombre: "Calentado", precio: 8000, recargo: 0, carneNombre: null },
    ],
  };
  const ctxEdit: Contexto = { ...ctx, anterior };

  it("platos e ítems existentes conservan su precio; los nuevos usan el vigente", () => {
    const r = armarPedido(
      {
        mesa: "3",
        platos: [plato("pollo", { id: "p1", sopa: "Mondongo" }), plato("res", { sopa: "Ajiaco" })],
        items: { d1: 2, a1: 1 },
      },
      ctxEdit,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.pedido.platos.map((p) => [p.id, p.precio])).toEqual([
      ["p1", 12000],
      [undefined, 15000],
    ]);
    expect(r.pedido.total).toBe(12000 + 15000 + 2 * 8000 + 2500);
  });

  it("quitar un plato baja el total", () => {
    const r = armarPedido({ mesa: "3", platos: [], items: { d1: 1 } }, ctxEdit);
    expect(r.ok && r.pedido.total).toBe(8000);
  });

  it("un id de plato inventado no hereda precio viejo", () => {
    const r = armarPedido({ mesa: "3", platos: [plato("pollo", { id: "otro", sopa: "Ajiaco" })], items: {} }, ctxEdit);
    expect(r.ok && r.pedido.platos[0]).toMatchObject({ id: undefined, precio: 15000 });
  });

  it("un id repetido solo hereda el precio una vez", () => {
    const r = armarPedido(
      {
        mesa: "3",
        platos: [plato("pollo", { id: "p1", sopa: "Mondongo" }), plato("res", { id: "p1", sopa: "Ajiaco" })],
        items: {},
      },
      ctxEdit,
    );
    expect(r.ok && r.pedido.platos.map((p) => p.precio)).toEqual([12000, 15000]);
  });

  it("conserva una sopa que ya no está en el menú solo si el plato ya la tenía", () => {
    expect(
      armarPedido({ mesa: "3", platos: [plato("pollo", { id: "p1", sopa: "Mondongo" })], items: {} }, ctxEdit).ok,
    ).toBe(true);
    expect(armarPedido({ mesa: "3", platos: [plato("pollo", { sopa: "Mondongo" })], items: {} }, ctxEdit).ok).toBe(
      false,
    );
  });

  it("conserva un desayuno quitado del menú que el pedido ya tenía", () => {
    const r = armarPedido({ mesa: "3", platos: [], items: { d1: 1 } }, { ...ctxEdit, catalogo: [] });
    expect(r.ok && r.pedido.items).toEqual([
      {
        menuItemId: "d1",
        tipo: "desayuno",
        nombre: "Calentado",
        precio: 8000,
        recargo: 0,
        cant: 1,
        carneDiaId: null,
        carneNombre: null,
      },
    ]);
  });

  it("cambiar el precio del menú no altera los pedidos ya guardados", () => {
    const r = armarPedido(
      { mesa: "3", platos: [plato("pollo", { id: "p1", sopa: "Mondongo" })], items: {} },
      { ...ctxEdit, precioAlmuerzo: 20000 },
    );
    expect(r.ok && r.pedido.total).toBe(12000);
  });
});

describe("desayunos con carne", () => {
  const ctxC: Contexto = {
    ...ctx,
    catalogo: [
      { id: "dc", tipo: "desayuno", nombre: "Calentado con carne", precio: 12000, llevaCarne: true },
      ...ctx.catalogo,
    ],
  };

  it("una línea por unidad con su carne; el precio no cambia por la carne", () => {
    const r = armarPedido(
      { mesa: "2", platos: [], items: { dc: 2, d1: 1 }, carnesItems: { dc: ["res", "pollo"] } },
      ctxC,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.pedido.items.map((i) => [i.nombre, i.cant, i.carneNombre, i.precio])).toEqual([
      ["Calentado con carne", 1, "Res", 12000],
      ["Calentado con carne", 1, "Pollo", 12000],
      ["Calentado", 1, null, 9000],
    ]);
    expect(r.pedido.total).toBe(2 * 12000 + 9000);
  });

  it("rechaza un desayuno con carne sin carne elegida", () => {
    const r = armarPedido({ mesa: "2", platos: [], items: { dc: 2 }, carnesItems: { dc: ["res"] } }, ctxC);
    expect(r).toEqual({ ok: false, error: 'Falta elegir la carne de "Calentado con carne" 2' });
    const sinLista = armarPedido({ mesa: "2", platos: [], items: { dc: 1 } }, ctxC);
    expect(sinLista.ok).toBe(false);
  });

  it("rechaza una carne que no es del día", () => {
    const r = armarPedido({ mesa: "2", platos: [], items: { dc: 1 }, carnesItems: { dc: ["cerdo"] } }, ctxC);
    expect(r.ok).toBe(false);
  });

  it("sin carnes registradas se puede pedir sin carne (igual que los platos)", () => {
    const r = armarPedido({ mesa: "2", platos: [], items: { dc: 1 } }, { ...ctxC, carnes: [] });
    expect(r.ok && r.pedido.items[0]).toMatchObject({ carneDiaId: null, carneNombre: null, cant: 1 });
  });

  it("ignora carnes enviadas para desayunos que no la llevan", () => {
    const r = armarPedido({ mesa: "2", platos: [], items: { d1: 1 }, carnesItems: { d1: ["res"] } }, ctxC);
    expect(r.ok && r.pedido.items[0]).toMatchObject({ cant: 1, carneDiaId: null });
  });

  it("bajar la cantidad quita los selectores sobrantes; subirla agrega vacíos", () => {
    expect(ajustarCarnes(["res", "pollo", "res"], 1)).toEqual(["res"]);
    expect(ajustarCarnes(["res"], 3)).toEqual(["res", null, null]);
    expect(ajustarCarnes(undefined, 0)).toEqual([]);
    // Carnes sobrantes que manda el cliente no se guardan
    const r = armarPedido({ mesa: "2", platos: [], items: { dc: 1 }, carnesItems: { dc: ["res", "pollo"] } }, ctxC);
    expect(r.ok && r.pedido.items.map((i) => i.carneNombre)).toEqual(["Res"]);
  });

  it("las líneas de carne del borrador incluyen platos y unidades de desayuno", () => {
    const b: Borrador = { mesa: "2", platos: [plato("pollo")], items: { dc: 2 }, carnesItems: { dc: ["res"] } };
    expect(lineasCarne(b, ctxC.catalogo)).toEqual(["pollo", "res", null]);
  });

  it("editar recalcula: conserva el precio guardado y cambia la carne", () => {
    const anterior = {
      tipo: "mesa" as const,
      platos: [],
      items: [
        {
          menuItemId: "dc",
          tipo: "desayuno" as const,
          nombre: "Calentado con carne",
          precio: 11000,
          recargo: 0,
          carneNombre: "Res",
        },
        {
          menuItemId: "dc",
          tipo: "desayuno" as const,
          nombre: "Calentado con carne",
          precio: 11000,
          recargo: 0,
          carneNombre: "Res",
        },
      ],
    };
    const r = armarPedido(
      { mesa: "2", platos: [], items: { dc: 3 }, carnesItems: { dc: ["pollo", "res", "pollo"] } },
      { ...ctxC, anterior },
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.pedido.items.map((i) => i.carneNombre)).toEqual(["Pollo", "Res", "Pollo"]);
    expect(r.pedido.total).toBe(3 * 11000);
  });

  it("un desayuno con carne quitado del menú sigue pidiendo carne al editar", () => {
    const anterior = {
      tipo: "mesa" as const,
      platos: [],
      items: [
        {
          menuItemId: "viejo",
          tipo: "desayuno" as const,
          nombre: "Changua con carne",
          precio: 7000,
          recargo: 0,
          carneNombre: "Res",
        },
      ],
    };
    const r = armarPedido({ mesa: "2", platos: [], items: { viejo: 1 } }, { ...ctx, anterior });
    expect(r).toEqual({ ok: false, error: 'Falta elegir la carne de "Changua con carne" 1' });
  });
});

it("ordena primero desayunos y luego adiciones, aunque el catálogo los mezcle", () => {
  const c: Contexto = {
    ...ctx,
    carnes: [],
    catalogo: [
      { id: "a1", tipo: "adicion", nombre: "Huevo", precio: 2500, llevaCarne: false },
      { id: "d2", tipo: "desayuno", nombre: "Changua", precio: 6000, llevaCarne: false },
      { id: "d1", tipo: "desayuno", nombre: "Calentado", precio: 9000, llevaCarne: false },
    ],
  };
  const r = armarPedido({ mesa: "1", platos: [], items: { a1: 1, d1: 1, d2: 1 } }, c);
  expect(r.ok && r.pedido.items.map((i) => i.nombre)).toEqual(["Changua", "Calentado", "Huevo"]);
});

describe("principio", () => {
  it("guarda un pedido con principio (snapshot de texto) sin cambiar el precio", () => {
    const r = armarPedido(
      { mesa: "4", platos: [plato("pollo", { sopa: "Ajiaco", principio: "Frijoles", jugo: "Mora" })], items: {} },
      ctx,
    );
    expect(r.ok && r.pedido.platos[0]).toMatchObject({
      sopa: "Ajiaco",
      principio: "Frijoles",
      jugo: "Mora",
      precio: 15000,
    });
    expect(r.ok && r.pedido.total).toBe(15000);
  });

  it("guarda un pedido sin principio (vacío o sin el campo, como los pedidos viejos)", () => {
    const vacio = armarPedido({ mesa: "4", platos: [plato("pollo", { principio: "  " })], items: {} }, ctx);
    expect(vacio.ok && vacio.pedido.platos[0].principio).toBeNull();
    const viejo = armarPedido(
      { mesa: "4", platos: [{ sopa: null, carneDiaId: "pollo", jugo: null, notas: "" }], items: {} },
      ctx,
    );
    expect(viejo.ok && viejo.pedido.platos[0].principio).toBeNull();
  });

  it("rechaza un principio que no está en el menú del día", () => {
    const r = armarPedido({ mesa: "4", platos: [plato("pollo", { principio: "Garbanzos" })], items: {} }, ctx);
    expect(r).toEqual({ ok: false, error: 'Plato 1: el principio "Garbanzos" no está en el menú de hoy' });
  });

  it("al editar conserva un principio que ya no está en el menú solo en el plato que lo tenía", () => {
    const anterior = {
      tipo: "mesa" as const,
      platos: [{ id: "p1", precio: 15000, recargo: 0, sopa: null, principio: "Garbanzos", jugo: null }],
      items: [],
    };
    const c = { ...ctx, anterior };
    expect(
      armarPedido({ mesa: "4", platos: [plato("pollo", { id: "p1", principio: "Garbanzos" })], items: {} }, c).ok,
    ).toBe(true);
    expect(armarPedido({ mesa: "4", platos: [plato("pollo", { principio: "Garbanzos" })], items: {} }, c).ok).toBe(
      false,
    );
  });
});

describe("precio según la sopa", () => {
  it("plato con sopa usa el precio del almuerzo", () => {
    const r = armarPedido({ mesa: "1", platos: [plato("pollo", { sopa: "Ajiaco" })], items: {} }, ctx);
    expect(r.ok && r.pedido.platos[0].precio).toBe(15000);
  });

  it('plato "Sin sopa" usa el precio sin sopa ($16.000)', () => {
    const r = armarPedido({ mesa: "1", platos: [plato("pollo", { sopa: null })], items: {} }, ctx);
    expect(r.ok && r.pedido.platos[0].precio).toBe(16000);
    const espacios = armarPedido({ mesa: "1", platos: [plato("pollo", { sopa: "  " })], items: {} }, ctx);
    expect(espacios.ok && espacios.pedido.platos[0]).toMatchObject({ sopa: null, precio: 16000 });
  });

  it("un pedido mezclado suma cada plato con su precio", () => {
    const b: Borrador = {
      mesa: "1",
      platos: [plato("pollo", { sopa: "Ajiaco" }), plato("res"), plato("pollo", { sopa: "Sancocho" })],
      items: { a1: 1 },
    };
    const r = armarPedido(b, ctx);
    expect(r.ok && r.pedido.platos.map((p) => p.precio)).toEqual([15000, 16000, 15000]);
    expect(r.ok && r.pedido.total).toBe(15000 + 16000 + 15000 + 2500);
    expect(totalBorrador(b, ctx)).toBe(r.ok && r.pedido.total); // el formulario muestra lo mismo
  });

  it("el formulario actualiza el precio del plato al cambiar la sopa", () => {
    expect(precioPlato({ sopa: "Ajiaco", carneDiaId: null, jugo: null, notas: "" }, ctx)).toBe(15000);
    expect(precioPlato({ sopa: null, carneDiaId: null, jugo: null, notas: "" }, ctx)).toBe(16000);
  });

  describe("al editar", () => {
    // Pedido guardado cuando los precios eran 12.000 con sopa y 13.000 sin sopa
    const anterior = {
      tipo: "mesa" as const,
      platos: [
        { id: "conSopa", precio: 12000, recargo: 0, sopa: "Ajiaco", principio: null, jugo: null },
        { id: "sinSopa", precio: 13000, recargo: 0, sopa: null, principio: null, jugo: null },
      ],
      items: [],
    };
    const c: Contexto = { ...ctx, anterior };

    it("un pedido viejo conserva su precio si no cambia de con/sin sopa", () => {
      const r = armarPedido(
        {
          mesa: "1",
          platos: [plato("pollo", { id: "conSopa", sopa: "Ajiaco" }), plato("res", { id: "sinSopa" })],
          items: {},
        },
        c,
      );
      expect(r.ok && r.pedido.platos.map((p) => p.precio)).toEqual([12000, 13000]);
      expect(r.ok && r.pedido.total).toBe(25000);
    });

    it("cambiar una sopa por otra (Ajiaco → Sancocho) no cambia el precio", () => {
      const r = armarPedido({ mesa: "1", platos: [plato("pollo", { id: "conSopa", sopa: "Sancocho" })], items: {} }, c);
      expect(r.ok && r.pedido.platos[0].precio).toBe(12000);
    });

    it("pasar de con sopa a sin sopa recalcula con el precio vigente", () => {
      const r = armarPedido({ mesa: "1", platos: [plato("pollo", { id: "conSopa", sopa: null })], items: {} }, c);
      expect(r.ok && r.pedido.platos[0].precio).toBe(16000);
      expect(precioPlato({ id: "conSopa", sopa: null, carneDiaId: null, jugo: null, notas: "" }, c)).toBe(16000);
    });

    it("pasar de sin sopa a con sopa recalcula con el precio vigente", () => {
      const r = armarPedido({ mesa: "1", platos: [plato("res", { id: "sinSopa", sopa: "Ajiaco" })], items: {} }, c);
      expect(r.ok && r.pedido.platos[0].precio).toBe(15000);
    });

    it("un plato nuevo en un pedido viejo usa el precio vigente según su sopa", () => {
      const r = armarPedido(
        { mesa: "1", platos: [plato("pollo", { id: "conSopa", sopa: "Ajiaco" }), plato("res")], items: {} },
        c,
      );
      expect(r.ok && r.pedido.platos.map((p) => p.precio)).toEqual([12000, 16000]);
    });
  });
});

describe("domicilios", () => {
  const dom = (platos: Borrador["platos"], items: Borrador["items"] = {}, extra: Partial<Borrador> = {}): Borrador => ({
    tipo: "domicilio",
    mesa: "",
    cliente: "Juan, Calle 10 #5-20",
    platos,
    items,
    ...extra,
  });

  it("domicilio con 1 almuerzo: precio + $2.000", () => {
    const r = armarPedido(dom([plato("pollo", { sopa: "Ajiaco" })]), ctx);
    expect(r.ok && r.pedido).toMatchObject({
      tipo: "domicilio",
      mesa: "",
      cliente: "Juan, Calle 10 #5-20",
      total: 17000,
    });
    expect(r.ok && r.pedido.platos[0]).toMatchObject({ precio: 15000, recargo: 2000 });
  });

  it("domicilio con 3 almuerzos: recargo 3 x $2.000 = $6.000", () => {
    const b = dom([
      plato("pollo", { sopa: "Ajiaco" }),
      plato("res", { sopa: "Ajiaco" }),
      plato("pollo", { sopa: "Sancocho" }),
    ]);
    const r = armarPedido(b, ctx);
    expect(r.ok && r.pedido.total).toBe(3 * 15000 + 6000);
    expect(r.ok && lineasRecargo(r.pedido)).toEqual([{ cant: 3, valor: 2000, total: 6000 }]);
    expect(totalBorrador(b, ctx)).toBe(r.ok && r.pedido.total); // el formulario muestra lo mismo
  });

  it("domicilio con desayunos: $2.000 por cada desayuno; las adiciones no llevan", () => {
    const b = dom([], { d1: 2, a1: 1 });
    const r = armarPedido(b, ctx);
    expect(r.ok && r.pedido.items.map((i) => [i.nombre, i.recargo])).toEqual([
      ["Calentado", 2000],
      ["Huevo", 0],
    ]);
    expect(r.ok && r.pedido.total).toBe(2 * (9000 + 2000) + 2500);
    expect(r.ok && lineasRecargo(r.pedido)).toEqual([{ cant: 2, valor: 2000, total: 4000 }]);
    expect(totalBorrador(b, ctx)).toBe(r.ok && r.pedido.total);
  });

  it("pedido mixto: recargo en almuerzos y desayunos, no en adiciones", () => {
    const b = dom([plato("pollo", { sopa: "Ajiaco" })], { d1: 1, a1: 2 });
    const r = armarPedido(b, ctx);
    expect(r.ok && r.pedido.total).toBe(15000 + 2000 + 9000 + 2000 + 2 * 2500);
    expect(r.ok && lineasRecargo(r.pedido)).toEqual([{ cant: 2, valor: 2000, total: 4000 }]);
    expect(r.ok && totalRecargos(r.pedido)).toBe(4000);
    expect(totalBorrador(b, ctx)).toBe(r.ok && r.pedido.total);
  });

  it("desayuno con carne a domicilio: recargo en cada unidad", () => {
    const c: Contexto = {
      ...ctx,
      catalogo: [{ id: "dc", tipo: "desayuno", nombre: "Calentado con carne", precio: 11000, llevaCarne: true }],
    };
    const r = armarPedido(dom([], { dc: 2 }, { carnesItems: { dc: ["pollo", "res"] } }), c);
    expect(r.ok && r.pedido.items.map((i) => [i.carneNombre, i.cant, i.recargo])).toEqual([
      ["Pollo", 1, 2000],
      ["Res", 1, 2000],
    ]);
    expect(r.ok && r.pedido.total).toBe(2 * 13000);
  });

  it("desayunos en mesa no llevan recargo", () => {
    const r = armarPedido({ mesa: "2", platos: [], items: { d1: 2 } }, ctx);
    expect(r.ok && r.pedido.items[0].recargo).toBe(0);
    expect(r.ok && r.pedido.total).toBe(18000);
  });

  it("totalPedido suma el recargo de cada unidad de desayuno", () => {
    expect(totalPedido({ platos: [], items: [{ precio: 9000, recargo: 2000, cant: 3 }] })).toBe(33000);
  });

  it("mezcla con sopa ($15.000 + $2.000) y sin sopa ($16.000 + $2.000)", () => {
    const r = armarPedido(dom([plato("pollo", { sopa: "Ajiaco" }), plato("res")]), ctx);
    expect(r.ok && r.pedido.platos.map((p) => p.precio + p.recargo)).toEqual([17000, 18000]);
    expect(r.ok && r.pedido.total).toBe(35000);
  });

  it("en mesa no hay recargo y la mesa es obligatoria; en domicilio el cliente es obligatorio", () => {
    const r = armarPedido({ mesa: "5", platos: [plato("pollo", { sopa: "Ajiaco" })], items: {} }, ctx);
    expect(r.ok && r.pedido).toMatchObject({ tipo: "mesa", mesa: "5", cliente: null, total: 15000 });
    expect(armarPedido({ tipo: "mesa", mesa: " ", cliente: "Juan", platos: [plato("pollo")], items: {} }, ctx)).toEqual(
      {
        ok: false,
        error: "Escribe la mesa",
      },
    );
    expect(armarPedido(dom([plato("pollo")], {}, { cliente: "  ", mesa: "5" }), ctx)).toEqual({
      ok: false,
      error: "Escribe el cliente / dirección del domicilio",
    });
  });

  it("domicilio guarda el cliente y no la mesa aunque el cliente la mande", () => {
    const r = armarPedido(dom([plato("pollo")], {}, { mesa: "7" }), ctx);
    expect(r.ok && r.pedido).toMatchObject({ mesa: "", cliente: "Juan, Calle 10 #5-20" });
  });

  describe("al editar", () => {
    const anteriorMesa: Anterior = {
      tipo: "mesa",
      platos: [{ id: "p1", precio: 15000, recargo: 0, sopa: "Ajiaco", principio: null, jugo: null }],
      items: [],
    };
    // Domicilio guardado cuando el recargo era $1.500
    const anteriorDom: Anterior = {
      tipo: "domicilio",
      platos: [{ id: "p1", precio: 15000, recargo: 1500, sopa: "Ajiaco", principio: null, jugo: null }],
      items: [],
    };

    it("cambiar de mesa a domicilio recalcula con el recargo vigente", () => {
      const r = armarPedido(dom([plato("pollo", { id: "p1", sopa: "Ajiaco" })]), { ...ctx, anterior: anteriorMesa });
      expect(r.ok && r.pedido.platos[0]).toMatchObject({ id: "p1", precio: 15000, recargo: 2000 });
      expect(r.ok && r.pedido.total).toBe(17000);
    });

    it("cambiar de domicilio a mesa quita el recargo", () => {
      const r = armarPedido(
        { tipo: "mesa", mesa: "3", platos: [plato("pollo", { id: "p1", sopa: "Ajiaco" })], items: {} },
        { ...ctx, anterior: anteriorDom },
      );
      expect(r.ok && r.pedido).toMatchObject({ tipo: "mesa", cliente: null, total: 15000 });
    });

    it("un domicilio viejo conserva su recargo; los platos nuevos usan el vigente", () => {
      const r = armarPedido(dom([plato("pollo", { id: "p1", sopa: "Ajiaco" }), plato("res", { sopa: "Ajiaco" })]), {
        ...ctx,
        anterior: anteriorDom,
      });
      expect(r.ok && r.pedido.platos.map((p) => p.recargo)).toEqual([1500, 2000]);
      expect(r.ok && lineasRecargo(r.pedido)).toEqual([
        { cant: 1, valor: 1500, total: 1500 },
        { cant: 1, valor: 2000, total: 2000 },
      ]);
      expect(r.ok && r.pedido.total).toBe(15000 + 1500 + 15000 + 2000);
    });

    it("desayunos al editar: el que ya estaba conserva su recargo; uno nuevo usa el vigente", () => {
      const c: Contexto = {
        ...ctx,
        catalogo: [...ctx.catalogo, { id: "d2", tipo: "desayuno", nombre: "Changua", precio: 6000, llevaCarne: false }],
        anterior: {
          ...anteriorDom,
          items: [{ menuItemId: "d1", tipo: "desayuno", nombre: "Calentado", precio: 9000, recargo: 1500, carneNombre: null }],
        },
      };
      const r = armarPedido(dom([], { d1: 2, d2: 1 }), c);
      expect(r.ok && r.pedido.items.map((i) => [i.nombre, i.recargo])).toEqual([
        ["Calentado", 1500],
        ["Changua", 2000],
      ]);
      expect(r.ok && r.pedido.total).toBe(2 * 10500 + 8000);
    });

    it("desayunos: de mesa a domicilio aplican el vigente; de domicilio a mesa se quita", () => {
      const conDesayuno = (a: Anterior, recargo: number): Contexto => ({
        ...ctx,
        anterior: {
          ...a,
          items: [{ menuItemId: "d1", tipo: "desayuno", nombre: "Calentado", precio: 9000, recargo, carneNombre: null }],
        },
      });
      const aDom = armarPedido(dom([], { d1: 1 }), conDesayuno(anteriorMesa, 0));
      expect(aDom.ok && aDom.pedido.total).toBe(11000);
      const aMesa = armarPedido({ tipo: "mesa", mesa: "3", platos: [], items: { d1: 1 } }, conDesayuno(anteriorDom, 1500));
      expect(aMesa.ok && aMesa.pedido.total).toBe(9000);
    });

    it("un pedido viejo en mesa (sin tipo) no cambia", () => {
      const r = armarPedido(
        { mesa: "3", platos: [plato("pollo", { id: "p1", sopa: "Ajiaco" })], items: {} },
        {
          ...ctx,
          recargoDomicilio: 5000,
          anterior: anteriorMesa,
        },
      );
      expect(r.ok && r.pedido).toMatchObject({ tipo: "mesa", total: 15000 });
    });
  });

  it("etiqueta para listas y cobro", () => {
    expect(etiquetaPedido({ mesa: "5" })).toBe("Mesa 5");
    expect(etiquetaPedido({ tipo: "domicilio", mesa: "", cliente: "Juan" })).toBe("Domicilio · Juan");
  });
});
