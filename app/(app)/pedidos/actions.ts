"use server";
import { z } from "zod";
import { ejecutar, ErrorUsuario, zId } from "@/lib/acciones";
import { getContextoPedido } from "@/lib/datos/contexto-pedido";
import { actualizarPedido, cambiarEstado, crearPedido, getPedido } from "@/lib/datos/pedidos";
import { fechaBogota } from "@/lib/negocio/fechas";
import { armarPedido, MAX_CANT, MAX_PLATOS, type Borrador } from "@/lib/negocio/pedido";
import { excesosDeStock, type Exceso } from "@/lib/negocio/stock";

const zOpcional = z.string().max(200).nullable();

const zEntrada = z.object({
  pedidoId: zId.optional(),
  confirmado: z.boolean(),
  borrador: z.object({
    tipo: z.enum(["mesa", "domicilio"]).optional(),
    mesa: z.string().max(100),
    cliente: z.string().max(300).optional(),
    platos: z
      .array(
        z.object({
          id: zId.optional(),
          sopa: zOpcional,
          principio: zOpcional.optional(),
          carneDiaId: zId.nullable(),
          jugo: zOpcional,
          notas: z.string().max(500),
        }),
      )
      .max(MAX_PLATOS, "Demasiados platos en un pedido"),
    items: z.record(zId, z.number().int().min(0).max(MAX_CANT)),
    carnesItems: z.record(zId, z.array(zId.nullable()).max(MAX_CANT)).optional(),
  }),
});

export type RespuestaGuardar = { estado: "guardado"; id: string } | { estado: "confirmar"; excesos: Exceso[] };

/**
 * Crea o edita un pedido. Todo se recalcula aquí: precios, total y stock.
 * Si alguna carne no alcanza y no viene `confirmado`, devuelve los excesos para confirmar.
 */
export async function guardarPedido(entrada: { pedidoId?: string; confirmado: boolean; borrador: Borrador }) {
  return ejecutar(zEntrada, entrada, async ({ pedidoId, confirmado, borrador }): Promise<RespuestaGuardar> => {
    const previo = pedidoId ? await getPedido(pedidoId) : null;
    if (pedidoId && (!previo || previo.estado !== "mesa"))
      throw new ErrorUsuario("Este pedido ya no está en mesa; no se puede editar");

    const fecha = previo?.fecha ?? fechaBogota();
    const { ctx, stock } = await getContextoPedido(fecha, previo ?? undefined);
    const r = armarPedido(borrador, ctx);
    if (!r.ok) throw new ErrorUsuario(r.error);

    // Stock recalculado aquí: platos del día + cada unidad de desayuno con carne.
    const excesos = excesosDeStock(stock, [
      ...r.pedido.platos.map((x) => x.carneDiaId),
      ...r.pedido.items.map((x) => x.carneDiaId),
    ]);
    if (excesos.length && !confirmado) return { estado: "confirmar", excesos };

    if (previo) {
      await actualizarPedido(previo.id, r.pedido);
      return { estado: "guardado", id: previo.id };
    }
    return { estado: "guardado", id: await crearPedido(fecha, r.pedido) };
  });
}

/** Anula un pedido en mesa. Sus carnes vuelven al inventario (ya no cuentan como vendidas). */
export async function anularPedido(id: string) {
  return ejecutar(zId, id, async (pedidoId) => {
    if (!(await cambiarEstado(pedidoId, "mesa", { estado: "anulado" })))
      throw new ErrorUsuario("Este pedido ya no está en mesa");
  });
}

const zCobro = z.object({
  id: zId,
  metodo: z.enum(["efectivo", "qr"]),
  recibido: z.number().int().min(0).max(100_000_000).nullable(),
});

/** Marca el pedido como pagado con método, valor recibido (solo efectivo), fecha y hora de pago. */
export async function cobrarPedido(entrada: { id: string; metodo: "efectivo" | "qr"; recibido: number | null }) {
  return ejecutar(zCobro, entrada, async ({ id, metodo, recibido }) => {
    const ahora = new Date();
    const ok = await cambiarEstado(id, "mesa", {
      estado: "pagado",
      metodoPago: metodo,
      recibido: metodo === "efectivo" && recibido ? recibido : null,
      fechaPago: fechaBogota(ahora),
      pagadoEn: ahora,
    });
    if (!ok) throw new ErrorUsuario("Este pedido ya no está en mesa");
  });
}

/** Devuelve un pedido pagado a "en mesa" y borra los datos del pago. */
export async function reabrirPedido(id: string) {
  return ejecutar(zId, id, async (pedidoId) => {
    const ok = await cambiarEstado(pedidoId, "pagado", {
      estado: "mesa",
      metodoPago: null,
      recibido: null,
      fechaPago: null,
      pagadoEn: null,
    });
    if (!ok) throw new ErrorUsuario("Este pedido ya no está pagado");
  });
}
