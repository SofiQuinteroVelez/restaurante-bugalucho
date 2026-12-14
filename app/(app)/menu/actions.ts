"use server";
import { and, eq, max } from "drizzle-orm";
import { z } from "zod";
import { ejecutar, ErrorUsuario, zId, zPesos, zTexto } from "@/lib/acciones";
import { db, schema } from "@/lib/db/client";
import { guardarConfig } from "@/lib/datos/config";
import { getMenuDia, getUltimoMenuConOpciones, guardarMenuDia } from "@/lib/datos/menu";
import { fechaBogota } from "@/lib/negocio/fechas";
import { LISTAS_MENU, menuCopiado, type ListaMenu } from "@/lib/negocio/menu";

const zLista = z.enum(LISTAS_MENU);
const zTipo = z.enum(["desayuno", "adicion"]);

// ---- Menú del día (siempre el de hoy en Bogotá) ----

export async function agregarOpcion(entrada: { lista: ListaMenu; valor: string }) {
  return ejecutar(z.object({ lista: zLista, valor: zTexto("la opción", 80) }), entrada, async ({ lista, valor }) => {
    const menu = await getMenuDia(fechaBogota());
    if (!menu[lista].includes(valor)) menu[lista] = [...menu[lista], valor];
    await guardarMenuDia(menu);
  });
}

export async function quitarOpcion(entrada: { lista: ListaMenu; valor: string }) {
  return ejecutar(z.object({ lista: zLista, valor: z.string() }), entrada, async ({ lista, valor }) => {
    const menu = await getMenuDia(fechaBogota());
    menu[lista] = menu[lista].filter((x) => x !== valor);
    await guardarMenuDia(menu);
  });
}

export async function guardarPrecioAlmuerzo(precio: number) {
  return ejecutar(zPesos, precio, async (p) => {
    const menu = await getMenuDia(fechaBogota());
    await guardarMenuDia({ ...menu, precioAlmuerzo: p });
  });
}

export async function guardarPrecioSinSopa(precio: number) {
  return ejecutar(zPesos, precio, async (p) => {
    const menu = await getMenuDia(fechaBogota());
    await guardarMenuDia({ ...menu, precioSinSopa: p });
  });
}

export async function guardarRecargoDomicilio(recargo: number) {
  return ejecutar(zPesos, recargo, async (r) => {
    const menu = await getMenuDia(fechaBogota());
    await guardarMenuDia({ ...menu, recargoDomicilio: r });
  });
}

/** Copia sopas, principios, jugos, precios y recargo de domicilio del último día con menú. */
export async function copiarMenuUltimoDia() {
  return ejecutar(z.undefined(), undefined, async () => {
    const hoy = fechaBogota();
    const ultimo = await getUltimoMenuConOpciones(hoy);
    if (!ultimo) throw new ErrorUsuario("No hay un día anterior con menú");
    await guardarMenuDia(menuCopiado(hoy, ultimo));
  });
}

// ---- Desayunos y adiciones fijos ----

export async function agregarItem(entrada: { tipo: "desayuno" | "adicion"; nombre: string; precio: number }) {
  return ejecutar(
    z.object({ tipo: zTipo, nombre: zTexto("el nombre", 80), precio: zPesos }),
    entrada,
    async ({ tipo, nombre, precio }) => {
      const t = schema.menuItem;
      const [r] = await db().select({ m: max(t.orden) }).from(t).where(eq(t.tipo, tipo));
      await db().insert(t).values({ tipo, nombre, precio, orden: (r?.m ?? 0) + 1 });
    },
  );
}

export async function editarItem(entrada: { id: string; nombre?: string; precio?: number; llevaCarne?: boolean }) {
  return ejecutar(
    z.object({
      id: zId,
      nombre: zTexto("el nombre", 80).optional(),
      precio: zPesos.optional(),
      llevaCarne: z.boolean().optional(),
    }),
    entrada,
    async ({ id, nombre, precio, llevaCarne }) => {
      if (nombre === undefined && precio === undefined && llevaCarne === undefined) return;
      const t = schema.menuItem;
      await db()
        .update(t)
        .set({
          ...(nombre !== undefined && { nombre }),
          ...(precio !== undefined && { precio }),
          ...(llevaCarne !== undefined && { llevaCarne }),
        })
        // "Lleva carne" solo aplica a desayunos
        .where(and(eq(t.id, id), eq(t.activo, true), llevaCarne ? eq(t.tipo, "desayuno") : undefined));
    },
  );
}

/** Se marca inactivo para que los pedidos viejos conserven la referencia. */
export async function quitarItem(id: string) {
  return ejecutar(zId, id, async (itemId) => {
    await db().update(schema.menuItem).set({ activo: false }).where(eq(schema.menuItem.id, itemId));
  });
}

// ---- Restaurante ----

export async function guardarNombre(nombre: string) {
  return ejecutar(zTexto("el nombre", 80), nombre, async (n) => {
    await guardarConfig({ nombre: n });
  });
}
