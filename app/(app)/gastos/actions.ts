"use server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { ejecutar, zId, zTexto } from "@/lib/acciones";
import { db, schema } from "@/lib/db/client";
import { esFechaValida } from "@/lib/negocio/fechas";

const zGasto = z.object({
  fecha: z.string().refine(esFechaValida, "Fecha no válida"),
  descripcion: zTexto("la descripción", 200),
  monto: z.number({ error: "Escribe el monto" }).int("Sin decimales").min(1, "Escribe descripción y monto").max(100_000_000),
  tipo: z.enum(["diario", "semanal"]),
});

export async function agregarGasto(entrada: z.infer<typeof zGasto>) {
  return ejecutar(zGasto, entrada, async (d) => {
    await db().insert(schema.gasto).values(d);
  });
}

export async function eliminarGasto(id: string) {
  return ejecutar(zId, id, async (gastoId) => {
    await db().delete(schema.gasto).where(eq(schema.gasto.id, gastoId));
  });
}
