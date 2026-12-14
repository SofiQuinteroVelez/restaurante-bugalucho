import "server-only";
import { getStock } from "@/lib/datos/cocina";
import { getItemsMenu, getMenuDia } from "@/lib/datos/menu";
import type { Pedido } from "@/lib/datos/pedidos";
import type { Anterior, Contexto } from "@/lib/negocio/pedido";
import type { StockCarne } from "@/lib/negocio/stock";

export function anteriorDe(p: Pedido): Anterior {
  return {
    tipo: p.tipo,
    platos: p.platos.map((x) => ({
      id: x.id,
      precio: x.precio,
      recargo: x.recargo,
      sopa: x.sopa,
      principio: x.principio,
      jugo: x.jugo,
    })),
    items: [...p.desayunos, ...p.adiciones].map((x) => ({
      menuItemId: x.menuItemId,
      tipo: x.tipo,
      nombre: x.nombre,
      precio: x.precio,
      recargo: x.recargo,
      carneNombre: x.carneNombre,
    })),
  };
}

/**
 * Todo lo necesario para armar o validar un pedido de una fecha:
 * menú del día, carnes con su stock (sin contar el propio pedido) y catálogo.
 */
export async function getContextoPedido(
  fecha: string,
  pedido?: Pedido,
): Promise<{ ctx: Contexto; stock: StockCarne[] }> {
  const [menu, stock, catalogo] = await Promise.all([getMenuDia(fecha), getStock(fecha, pedido?.id), getItemsMenu()]);
  return {
    stock,
    ctx: {
      precioAlmuerzo: menu.precioAlmuerzo,
      precioSinSopa: menu.precioSinSopa,
      recargoDomicilio: menu.recargoDomicilio,
      sopas: menu.sopas,
      principios: menu.principios,
      jugos: menu.jugos,
      carnes: stock.map((s) => ({ id: s.id, nombre: s.nombre })),
      catalogo,
      anterior: pedido ? anteriorDe(pedido) : undefined,
    },
  };
}
