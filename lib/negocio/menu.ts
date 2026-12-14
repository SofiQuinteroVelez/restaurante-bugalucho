// Menú del día: listas de opciones (sopas, principios, jugos) y precio del almuerzo.

export const LISTAS_MENU = ["sopas", "principios", "jugos"] as const;
export type ListaMenu = (typeof LISTAS_MENU)[number];

export const PRECIO_SIN_SOPA_INICIAL = 16000;
export const RECARGO_DOMICILIO_INICIAL = 2000;

export type MenuDia = {
  fecha: string;
  precioAlmuerzo: number; // plato con sopa
  precioSinSopa: number; // plato "Sin sopa"
  recargoDomicilio: number; // por almuerzo, en domicilios
  sopas: string[];
  principios: string[];
  jugos: string[];
};

/** ¿El menú tiene alguna opción (sopa, principio o jugo)? */
export function tieneOpciones(m: Pick<MenuDia, ListaMenu>): boolean {
  return LISTAS_MENU.some((l) => m[l].length > 0);
}

/** "Copiar del último día": sopas, principios, jugos, precios y recargo de domicilio del último menú. */
export function menuCopiado(fecha: string, ultimo: MenuDia): MenuDia {
  return {
    fecha,
    precioAlmuerzo: ultimo.precioAlmuerzo,
    precioSinSopa: ultimo.precioSinSopa,
    recargoDomicilio: ultimo.recargoDomicilio,
    sopas: [...ultimo.sopas],
    principios: [...ultimo.principios],
    jugos: [...ultimo.jugos],
  };
}
