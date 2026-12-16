// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Activity, type ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Borrador, Contexto } from "@/lib/negocio/pedido";
import type { StockCarne } from "@/lib/negocio/stock";
import { FormularioPedido } from "./formulario-pedido";

// Next.js: el router y la Server Action se simulan; la lógica del formulario es la real.
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn() }) }));
const guardarPedido = vi.fn();
vi.mock("./actions", () => ({ guardarPedido: (...a: unknown[]) => guardarPedido(...a) }));

const ctx: Contexto = {
  precioAlmuerzo: 17000,
  precioSinSopa: 16000,
  recargoDomicilio: 2000,
  sopas: ["Ajiaco"],
  principios: ["Frijoles"],
  jugos: ["Mora"],
  carnes: [{ id: "pollo", nombre: "Pollo" }],
  catalogo: [
    { id: "d1", tipo: "desayuno", nombre: "Calentado", precio: 9000, llevaCarne: false },
    { id: "a1", tipo: "adicion", nombre: "Huevo", precio: 2500, llevaCarne: false },
  ],
};
const stock: StockCarne[] = [
  { id: "pollo", nombre: "Pollo", inicial: 20, vendidas: 0, vendidasPlatos: 0, vendidasDesayunos: 0, vendidasTrabajador: 0, vendidasTiquetera: 0, vendidasFiado: 0, quedan: 20 },
];
// Lo mismo que manda la página de Nuevo pedido.
const nuevo = (): Borrador => ({
  mesa: "",
  platos: [{ sopa: null, principio: null, carneDiaId: null, jugo: null, notas: "" }],
  items: {},
});

/** Simula la navegación de Next con cacheComponents: la pantalla se oculta con <Activity> y luego se vuelve a mostrar. */
function montar(props: ComponentProps<typeof FormularioPedido>) {
  const vista = (modo: "visible" | "hidden", p = props) => (
    <Activity mode={modo}>
      <FormularioPedido {...p} />
    </Activity>
  );
  const r = render(vista("visible"));
  return {
    ...r,
    salirYVolver: (p = props) => {
      act(() => r.rerender(vista("hidden", p)));
      act(() => r.rerender(vista("visible", p)));
    },
  };
}

const valor = (sel: string) => (document.querySelector(sel) as HTMLInputElement | HTMLSelectElement | null)?.value;
const total = () => document.querySelector(".text-acento")?.textContent;
const cantidad = (nombre: string) => screen.getByLabelText(`Cantidad de ${nombre}`).textContent;

/** Llena todo el formulario: mesa, sopa, principio, carne, jugo, notas, otro plato, desayuno y adición. */
function llenar() {
  fireEvent.change(screen.getByLabelText("Mesa"), { target: { value: "5" } });
  fireEvent.change(screen.getByLabelText("Sopa"), { target: { value: "Ajiaco" } });
  fireEvent.change(screen.getByLabelText("Principio"), { target: { value: "Frijoles" } });
  fireEvent.change(screen.getByLabelText("Carne"), { target: { value: "pollo" } });
  fireEvent.change(screen.getByLabelText("Jugo"), { target: { value: "Mora" } });
  fireEvent.change(screen.getByLabelText("Especificaciones del plato"), { target: { value: "Sin ensalada" } });
  fireEvent.click(screen.getByRole("button", { name: "Agregar un Calentado" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar un Huevo" }));
  fireEvent.click(screen.getByRole("button", { name: "Agregar un Huevo" }));
}

/** El formulario está igual que uno recién abierto. */
function esperarVacio(totalVacio: string | null | undefined) {
  expect(valor("#mesa")).toBe("");
  expect(screen.getAllByRole("region", { name: /^Plato/ })).toHaveLength(1);
  expect(valor('[id^="sopa-"]')).toBe("");
  expect(valor('[id^="principio-"]')).toBe("");
  expect(valor('[id^="carne-"]')).toBe("");
  expect(valor('[id^="jugo-"]')).toBe("");
  expect(valor('[id^="notas-"]')).toBe("");
  expect(cantidad("Calentado")).toBe("0");
  expect(cantidad("Huevo")).toBe("0");
  expect(screen.getByRole("radio", { name: "En mesa" }).getAttribute("aria-checked")).toBe("true");
  expect(total()).toBe(totalVacio);
}

beforeEach(() => {
  push.mockReset();
  guardarPedido.mockReset();
  guardarPedido.mockResolvedValue({ ok: true, data: { estado: "guardado", id: "p-nuevo" } });
});
afterEach(cleanup);

describe("Nuevo pedido: siempre empieza vacío", () => {
  for (const boton of ["Guardar", "Guardar e imprimir"]) {
    it(`después de "${boton}", al abrir Nuevo pedido otra vez el formulario está vacío`, async () => {
      const f = montar({ ctx, stock, inicial: nuevo() });
      const totalVacio = total();
      llenar();
      expect(valor("#mesa")).toBe("5");
      expect(total()).not.toBe(totalVacio);

      await act(async () => fireEvent.click(screen.getByRole("button", { name: boton })));
      expect(guardarPedido).toHaveBeenCalledTimes(1);
      expect(push).toHaveBeenCalledWith(boton === "Guardar" ? "/pedidos" : "/pedidos?imprimir=p-nuevo");

      f.salirYVolver(); // Next oculta /pedidos/nuevo al ir a /pedidos y la vuelve a mostrar con "Nuevo pedido"
      esperarVacio(totalVacio);
    });
  }

  it("después de Cancelar, el formulario está vacío", () => {
    const f = montar({ ctx, stock, inicial: nuevo() });
    const totalVacio = total();
    llenar();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(push).toHaveBeenCalledWith("/pedidos");
    f.salirYVolver();
    esperarVacio(totalVacio);
  });

  it("después de cambiar a domicilio y salir por otra pestaña, vuelve en mesa y sin cliente", () => {
    const f = montar({ ctx, stock, inicial: nuevo() });
    fireEvent.click(screen.getByRole("radio", { name: "Domicilio" }));
    fireEvent.change(screen.getByLabelText("Cliente / dirección"), { target: { value: "Juan" } });
    f.salirYVolver();
    expect(screen.getByRole("radio", { name: "En mesa" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.queryByLabelText("Cliente / dirección")).toBeNull();
  });

  it("un pedido nuevo recién abierto no trae nada: mesa vacía, un plato vacío y total del plato vacío", () => {
    montar({ ctx, stock, inicial: nuevo() });
    esperarVacio("$16.000"); // un plato "Sin sopa" sin nada más
  });
});

describe("Editar pedido: carga los datos del pedido", () => {
  const guardado = (mesa: string, notas: string): Borrador => ({
    tipo: "mesa",
    mesa,
    cliente: "",
    platos: [{ id: "p1", sopa: "Ajiaco", principio: "Frijoles", carneDiaId: "pollo", jugo: "Mora", notas }],
    items: { d1: 2 },
  });
  const anterior = {
    tipo: "mesa" as const,
    platos: [{ id: "p1", precio: 17000, recargo: 0, sopa: "Ajiaco", principio: "Frijoles", jugo: "Mora" }],
    items: [{ menuItemId: "d1", tipo: "desayuno" as const, nombre: "Calentado", precio: 9000, recargo: 0, carneNombre: null }],
  };

  it("muestra los datos guardados del pedido", () => {
    montar({ pedidoId: "x", ctx: { ...ctx, anterior }, stock, inicial: guardado("3", "Sin cebolla") });
    expect(valor("#mesa")).toBe("3");
    expect(valor('[id^="sopa-"]')).toBe("Ajiaco");
    expect(valor('[id^="carne-"]')).toBe("pollo");
    expect(valor('[id^="notas-"]')).toBe("Sin cebolla");
    expect(cantidad("Calentado")).toBe("2");
    expect(total()).toBe("$35.000");
  });

  it("cambios sin guardar se descartan al salir: al volver muestra lo guardado", () => {
    const f = montar({ pedidoId: "x", ctx: { ...ctx, anterior }, stock, inicial: guardado("3", "Sin cebolla") });
    fireEvent.change(screen.getByLabelText("Mesa"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar un Huevo" }));
    f.salirYVolver();
    expect(valor("#mesa")).toBe("3");
    expect(cantidad("Huevo")).toBe("0");
  });

  it("si el pedido cambió en el servidor, al volver muestra los datos nuevos", () => {
    const props = { pedidoId: "x", ctx: { ...ctx, anterior }, stock, inicial: guardado("3", "Sin cebolla") };
    const f = montar(props);
    f.salirYVolver({ ...props, inicial: guardado("4", "Bien asado") });
    expect(valor("#mesa")).toBe("4");
    expect(valor('[id^="notas-"]')).toBe("Bien asado");
  });
});
