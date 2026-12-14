"use server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { ejecutar, ErrorUsuario, zId, zTexto } from "@/lib/acciones";
import { db, schema } from "@/lib/db/client";
import { getCarnes, getNombresUltimoDia } from "@/lib/datos/cocina";
import { fechaBogota } from "@/lib/negocio/fechas";

// Cocina siempre trabaja sobre las carnes de hoy (Bogotá).

const zCantidad = z
  .number({ error: "Escribe la cantidad" })
  .int("Sin decimales")
  .min(0, "No puede ser negativa")
  .max(10_000, "Cantidad demasiado alta");

export async function agregarCarne(entrada: { nombre: string; inicial: number }) {
  return ejecutar(z.object({ nombre: zTexto("el nombre de la carne", 80), inicial: zCantidad }), entrada, async (d) => {
    await db().insert(schema.carneDia).values({ fecha: fechaBogota(), nombre: d.nombre, inicial: d.inicial });
  });
}

export async function editarInicial(entrada: { id: string; inicial: number }) {
  return ejecutar(z.object({ id: zId, inicial: zCantidad }), entrada, async ({ id, inicial }) => {
    const t = schema.carneDia;
    await db()
      .update(t)
      .set({ inicial })
      .where(and(eq(t.id, id), eq(t.fecha, fechaBogota())));
  });
}

/** Los platos ya vendidos conservan el nombre de la carne para el ticket. */
export async function quitarCarne(id: string) {
  return ejecutar(zId, id, async (carneId) => {
    const t = schema.carneDia;
    await db()
      .delete(t)
      .where(and(eq(t.id, carneId), eq(t.fecha, fechaBogota())));
  });
}

/** Trae los nombres de las carnes del último día, con cantidad inicial 0. */
export async function copiarCarnesUltimoDia() {
  return ejecutar(z.undefined(), undefined, async () => {
    const hoy = fechaBogota();
    if ((await getCarnes(hoy)).length) throw new ErrorUsuario("Ya hay carnes registradas hoy");
    const nombres = await getNombresUltimoDia(hoy);
    if (!nombres.length) throw new ErrorUsuario("No hay un día anterior con carnes");
    await db()
      .insert(schema.carneDia)
      .values(
        // creadoEn escalonado para conservar el orden original
        nombres.map((nombre, i) => ({ fecha: hoy, nombre, inicial: 0, creadoEn: new Date(Date.now() + i) })),
      );
  });
}
