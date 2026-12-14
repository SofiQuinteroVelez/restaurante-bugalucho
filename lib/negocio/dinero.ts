/** Formato COP sin decimales: 15000 -> "$15.000", -2500 -> "-$2.500". */
export function fmt(n: number | null | undefined): string {
  const v = Math.round(n ?? 0);
  const abs = Math.abs(v)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (v < 0 ? "-$" : "$") + abs;
}

/** Convierte lo escrito en un campo a pesos enteros. Vacío o inválido -> null. */
export function leerPesos(texto: string): number | null {
  const limpio = texto.replace(/[$.\s]/g, "");
  if (!/^\d+$/.test(limpio)) return null;
  return Number(limpio);
}
