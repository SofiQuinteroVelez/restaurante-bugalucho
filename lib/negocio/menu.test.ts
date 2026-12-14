import { describe, expect, it } from "vitest";
import { menuCopiado, tieneOpciones, type MenuDia } from "./menu";

const ultimo: MenuDia = {
  fecha: "2026-12-12",
  precioAlmuerzo: 17000,
  precioSinSopa: 14000,
  recargoDomicilio: 2500,
  sopas: ["Ajiaco"],
  principios: ["Frijoles", "Lentejas"],
  jugos: ["Mora"],
};

describe("copiar menú del último día", () => {
  it("copia sopas, principios, jugos, los dos precios y el recargo de domicilio a la fecha nueva", () => {
    expect(menuCopiado("2026-12-13", ultimo)).toEqual({
      fecha: "2026-12-13",
      precioAlmuerzo: 17000,
      precioSinSopa: 14000,
      recargoDomicilio: 2500,
      sopas: ["Ajiaco"],
      principios: ["Frijoles", "Lentejas"],
      jugos: ["Mora"],
    });
  });

  it("es una copia independiente (cambiar el día nuevo no toca el anterior)", () => {
    const nuevo = menuCopiado("2026-12-13", ultimo);
    nuevo.principios.push("Garbanzos");
    expect(ultimo.principios).toEqual(["Frijoles", "Lentejas"]);
  });

  it("un menú con solo principios cuenta como menú con opciones", () => {
    expect(tieneOpciones({ sopas: [], principios: ["Frijoles"], jugos: [] })).toBe(true);
    expect(tieneOpciones({ sopas: [], principios: [], jugos: [] })).toBe(false);
  });
});
