import { describe, expect, it } from "vitest";
import { fmt, leerPesos } from "./dinero";
import { esFechaValida, fechaBogota, horaBogota, lunesDe, sumarDias } from "./fechas";

describe("fechas en Bogotá", () => {
  it("'hoy' es el día calendario en Bogotá (UTC−5), no en UTC", () => {
    // 2026-12-14 03:30 UTC = 2026-12-13 22:30 en Bogotá
    const t = new Date("2026-12-14T03:30:00Z");
    expect(fechaBogota(t)).toBe("2026-12-13");
    expect(horaBogota(t)).toBe("22:30");
    expect(fechaBogota(new Date("2026-12-14T05:00:00Z"))).toBe("2026-12-14");
  });

  it("semana de lunes a domingo", () => {
    expect(lunesDe("2026-12-13")).toBe("2026-12-07"); // domingo
    expect(lunesDe("2026-12-07")).toBe("2026-12-07"); // lunes
    expect(lunesDe("2027-01-01")).toBe("2026-12-28"); // cruza el año
    expect(sumarDias("2026-12-28", 6)).toBe("2027-01-03");
  });

  it("valida fechas", () => {
    expect(esFechaValida("2026-02-29")).toBe(false);
    expect(esFechaValida("2028-02-29")).toBe(true);
    expect(esFechaValida("13-12-2026")).toBe(false);
    expect(esFechaValida(undefined)).toBe(false);
  });
});

describe("pesos colombianos", () => {
  it("formato $15.000 sin decimales", () => {
    expect(fmt(15000)).toBe("$15.000");
    expect(fmt(1234567)).toBe("$1.234.567");
    expect(fmt(0)).toBe("$0");
    expect(fmt(-2500)).toBe("-$2.500");
    expect(fmt(999.6)).toBe("$1.000");
  });
  it("lee lo escrito en los campos", () => {
    expect(leerPesos("15000")).toBe(15000);
    expect(leerPesos("$15.000")).toBe(15000);
    expect(leerPesos("")).toBeNull();
    expect(leerPesos("abc")).toBeNull();
    expect(leerPesos("-5")).toBeNull();
  });
});
