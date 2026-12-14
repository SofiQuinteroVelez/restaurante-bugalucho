// Fechas siempre en la zona horaria de Bogotá. Una "fecha" es un texto YYYY-MM-DD.
export const ZONA = "America/Bogota";

const fmtFecha = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const fmtHora = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONA,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Día calendario en Bogotá (YYYY-MM-DD) para un instante dado. */
export function fechaBogota(instante: Date = new Date()): string {
  return fmtFecha.format(instante);
}

/** Hora HH:MM en Bogotá para un instante dado. */
export function horaBogota(instante: Date): string {
  return fmtHora.format(instante);
}

export function esFechaValida(f: unknown): f is string {
  if (typeof f !== "string" || !RE_FECHA.test(f)) return false;
  const [y, m, d] = f.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function aUTC(f: string): Date {
  const [y, m, d] = f.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function deUTC(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

export function sumarDias(f: string, n: number): string {
  const dt = aUTC(f);
  dt.setUTCDate(dt.getUTCDate() + n);
  return deUTC(dt);
}

/** Lunes de la semana (lunes a domingo) que contiene la fecha. */
export function lunesDe(f: string): string {
  const dt = aUTC(f);
  const dif = (dt.getUTCDay() + 6) % 7;
  return sumarDias(f, -dif);
}

const fmtLarga = new Intl.DateTimeFormat("es-CO", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** "sábado, 13 de diciembre" para una fecha YYYY-MM-DD. */
export function fechaLarga(f: string): string {
  return fmtLarga.format(aUTC(f));
}
