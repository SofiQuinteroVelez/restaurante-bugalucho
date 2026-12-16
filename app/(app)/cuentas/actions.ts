"use server";
import { z } from "zod";
import { ejecutar, ErrorUsuario, zId, zPesos, zTexto } from "@/lib/acciones";
import { getStock, getCarnes } from "@/lib/datos/cocina";
import { guardarConfig } from "@/lib/datos/config";
import * as datos from "@/lib/datos/cuentas";
import { getMenuDia } from "@/lib/datos/menu";
import {
  asignarTiqueteras,
  MAX_CANT_ALMUERZO,
  NOMBRE_TIPO,
  precioAlmuerzoCuenta,
  TIPOS_PERSONA,
  validarAlmuerzo,
} from "@/lib/negocio/cuentas";
import { fmt } from "@/lib/negocio/dinero";
import { fechaBogota } from "@/lib/negocio/fechas";
import { excesosDeStock, type Exceso } from "@/lib/negocio/stock";

const zTipoPersona = z.enum(TIPOS_PERSONA);
const zMetodo = z.enum(["efectivo", "qr"]);
const zNombre = zTexto("el nombre", 80);

/** Postgres: violación de índice único (nombre repetido). */
const esDuplicado = (e: unknown) => {
  const x = e as { code?: string; cause?: { code?: string } };
  return x?.code === "23505" || x?.cause?.code === "23505";
};

async function personaActiva(id: string) {
  const p = await datos.getPersona(id);
  if (!p) throw new ErrorUsuario("Esa persona no existe");
  if (!p.activa) throw new ErrorUsuario(`${p.nombre} está inactiva. Actívala para registrarle movimientos.`);
  return p;
}

// ---------- Personas ----------

export async function crearPersona(entrada: { nombre: string; tipo: string }) {
  return ejecutar(z.object({ nombre: zNombre, tipo: zTipoPersona }), entrada, async ({ nombre, tipo }) => {
    try {
      return await datos.crearPersona(nombre.replace(/\s+/g, " "), tipo);
    } catch (e) {
      if (esDuplicado(e)) throw new ErrorUsuario("Ya existe una persona con ese nombre");
      throw e;
    }
  });
}

/** Cambia nombre, tipo o si está activa. Los almuerzos viejos conservan el tipo con que se registraron. */
export async function editarPersona(entrada: { id: string; nombre?: string; tipo?: string; activa?: boolean }) {
  return ejecutar(
    z.object({ id: zId, nombre: zNombre.optional(), tipo: zTipoPersona.optional(), activa: z.boolean().optional() }),
    entrada,
    async ({ id, nombre, tipo, activa }) => {
      try {
        const ok = await datos.actualizarPersona(id, {
          ...(nombre !== undefined && { nombre: nombre.replace(/\s+/g, " ") }),
          ...(tipo !== undefined && { tipo }),
          ...(activa !== undefined && { activa }),
        });
        if (!ok) throw new ErrorUsuario("Esa persona no existe");
      } catch (e) {
        if (esDuplicado(e)) throw new ErrorUsuario("Ya existe una persona con ese nombre");
        throw e;
      }
    },
  );
}

// ---------- Almuerzos ----------

const zOpcional = z.string().max(80).nullable();

const zAlmuerzo = z.object({
  personaId: zId,
  confirmadoDuplicado: z.boolean(),
  confirmadoStock: z.boolean(),
  almuerzo: z.object({
    sopa: zOpcional,
    principio: zOpcional,
    carneDiaId: zId.nullable(),
    jugo: zOpcional,
    notas: z.string().max(200),
    cantidad: z.number().int().min(1).max(MAX_CANT_ALMUERZO),
  }),
});

export type RespuestaAlmuerzo =
  | { estado: "guardado" }
  | { estado: "duplicado"; nombre: string; yaHoy: number }
  | { estado: "confirmar"; excesos: Exceso[] };

/**
 * Registra el almuerzo de una persona, siempre con la fecha de hoy. Todo se calcula aquí:
 * precio (solo el fiado paga, sin recargo de domicilio), tiquetera a descontar y stock de carne.
 */
export async function registrarAlmuerzo(entrada: z.input<typeof zAlmuerzo>) {
  return ejecutar(zAlmuerzo, entrada, async ({ personaId, confirmadoDuplicado, confirmadoStock, almuerzo }): Promise<RespuestaAlmuerzo> => {
    const persona = await personaActiva(personaId);
    const fecha = fechaBogota();
    const [menu, carnes, stock] = await Promise.all([getMenuDia(fecha), getCarnes(fecha), getStock(fecha)]);

    const v = validarAlmuerzo(almuerzo, { ...menu, carnes });
    if (!v.ok) throw new ErrorUsuario(v.error);
    const a = v.almuerzo;

    // Tiquetera: que alcance antes de preguntar nada más.
    let partes: { tiqueteraId: string | null; cantidad: number }[] = [{ tiqueteraId: null, cantidad: a.cantidad }];
    if (persona.tipo === "tiquetera") {
      const r = asignarTiqueteras(await datos.getTiqueterasActivas(personaId), a.cantidad);
      if (!r.ok) throw new ErrorUsuario(r.error);
      partes = r.partes;
    }

    if (persona.tipo !== "fiado" && !confirmadoDuplicado) {
      const yaHoy = await datos.contarAlmuerzosDelDia(personaId, fecha);
      if (yaHoy > 0) return { estado: "duplicado", nombre: persona.nombre, yaHoy };
    }

    const excesos = excesosDeStock(stock, Array(a.cantidad).fill(a.carneDiaId));
    if (excesos.length && !confirmadoStock) return { estado: "confirmar", excesos };

    const { precio, precioReferencia } = precioAlmuerzoCuenta(persona.tipo, a.sopa, menu);
    const { cantidad: _c, ...resto } = a;
    void _c;
    const ids = await datos.insertarAlmuerzos(
      { ...resto, personaId, tipo: persona.tipo, fecha, precio, precioReferencia },
      partes,
    );

    // Si dos registros simultáneos usaron el mismo cupo, se deshace este.
    if (persona.tipo === "tiquetera") {
      const usadas = partes.map((p) => p.tiqueteraId).filter((x): x is string => !!x);
      if (await datos.tiqueterasEnNegativo(usadas)) {
        await datos.deshacerAlmuerzos(ids);
        throw new ErrorUsuario("La tiquetera ya no tiene almuerzos suficientes. Revisa y vuelve a intentar.");
      }
    }
    return { estado: "guardado" };
  });
}

/** Anula un almuerzo: la carne vuelve al inventario, el almuerzo a la tiquetera y baja la deuda del fiado. */
export async function anularAlmuerzo(id: string) {
  return ejecutar(zId, id, async (almuerzoId) => {
    if (!(await datos.anularAlmuerzo(almuerzoId))) throw new ErrorUsuario("Ese almuerzo ya estaba anulado");
  });
}

// ---------- Tiqueteras ----------

export async function venderTiquetera(entrada: { personaId: string; cantidad: number; precio: number; metodoPago: string }) {
  return ejecutar(
    z.object({
      personaId: zId,
      cantidad: z.number({ error: "Escribe la cantidad" }).int("Sin decimales").min(1, "Mínimo 1 almuerzo").max(100, "Máximo 100 almuerzos"),
      precio: zPesos,
      metodoPago: zMetodo,
    }),
    entrada,
    async ({ personaId, cantidad, precio, metodoPago }) => {
      const p = await personaActiva(personaId);
      if (p.tipo !== "tiquetera")
        throw new ErrorUsuario(`Solo se venden tiqueteras a personas de tipo Tiquetera (${p.nombre} es ${NOMBRE_TIPO[p.tipo]})`);
      await datos.insertarTiquetera({ personaId, cantidad, precio, metodoPago, fecha: fechaBogota() });
    },
  );
}

export async function anularTiquetera(id: string) {
  return ejecutar(zId, id, async (tiqueteraId) => {
    if (!(await datos.anularTiquetera(tiqueteraId)))
      throw new ErrorUsuario("No se puede anular: ya se usó algún almuerzo de esta tiquetera o ya estaba anulada");
  });
}

export async function guardarValoresTiquetera(entrada: { cantidad: number; precio: number }) {
  return ejecutar(
    z.object({
      cantidad: z.number({ error: "Escribe la cantidad" }).int("Sin decimales").min(1, "Mínimo 1 almuerzo").max(100, "Máximo 100 almuerzos"),
      precio: zPesos,
    }),
    entrada,
    async ({ cantidad, precio }) => {
      await guardarConfig({ tiqueteraCantidad: cantidad, tiqueteraPrecio: precio });
    },
  );
}

// ---------- Pagos de fiado ----------

export async function registrarPago(entrada: { personaId: string; monto: number; metodoPago: string; nota: string }) {
  return ejecutar(
    z.object({
      personaId: zId,
      monto: zPesos.min(1, "Escribe un monto mayor que 0"),
      metodoPago: zMetodo,
      nota: z.string().trim().max(200, "La nota es demasiado larga"),
    }),
    entrada,
    async ({ personaId, monto, metodoPago, nota }) => {
      const p = await datos.getPersona(personaId);
      if (!p) throw new ErrorUsuario("Esa persona no existe");
      const deuda = await datos.getDeuda(personaId);
      if (deuda <= 0) throw new ErrorUsuario(`${p.nombre} no tiene deuda`);
      if (monto > deuda) throw new ErrorUsuario(`El pago no puede ser mayor que la deuda (${fmt(deuda)})`);
      await datos.insertarPago({ personaId, monto, metodoPago, nota, fecha: fechaBogota() });
    },
  );
}

export async function anularPago(id: string) {
  return ejecutar(zId, id, async (pagoId) => {
    if (!(await datos.anularPago(pagoId))) throw new ErrorUsuario("Ese pago ya estaba anulado");
  });
}
