"use client";
import { ArrowLeft, Ban, Pencil, Printer, ReceiptText, Ticket } from "lucide-react";
import { useState } from "react";
import { useConfirmar } from "@/components/confirmar";
import { useImprimir } from "@/components/impresion";
import { TicketEstadoCuenta } from "@/components/tickets";
import { Boton, BotonLink, Cifra, EstadoVacio, Etiqueta, TituloSeccion } from "@/components/ui";
import { useAccion } from "@/components/use-accion";
import type { CuentaPersona } from "@/lib/datos/cuentas";
import { NOMBRE_TIPO, puedeAnularTiquetera } from "@/lib/negocio/cuentas";
import { fmt } from "@/lib/negocio/dinero";
import { anularAlmuerzo, anularPago, anularTiquetera } from "../actions";
import type { MenuCuentas, PersonaResumen } from "../dialogos";
import { AccionesPersona, Dialogos, useDialogo } from "../panel-cuentas";

export function DetallePersona({
  cuenta,
  hoy,
  nombreRestaurante,
  menu,
  valoresTiquetera,
}: {
  cuenta: CuentaPersona;
  hoy: string;
  nombreRestaurante: string;
  menu: MenuCuentas;
  valoresTiquetera: { cantidad: number; precio: number };
}) {
  const [abierto, setAbierto] = useDialogo();
  const { run, pendiente } = useAccion();
  const confirmar = useConfirmar();
  const imprimir = useImprimir();
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const p = cuenta.persona;
  const comioHoy = cuenta.movimientos
    .filter((m) => m.clase === "almuerzo" && m.estado === "activo" && m.fecha === hoy)
    .reduce((s, m) => s + m.cantidad, 0);
  const resumen: PersonaResumen = { ...p, restantes: cuenta.restantes, deuda: cuenta.deuda, comioHoy };

  const movs = cuenta.movimientos.filter((m) => (!desde || m.fecha >= desde) && (!hasta || m.fecha <= hasta));
  const almuerzosMes = cuenta.movimientos
    .filter((m) => m.clase === "almuerzo" && m.estado === "activo" && m.fecha.slice(0, 7) === hoy.slice(0, 7))
    .reduce((s, m) => s + m.cantidad, 0);

  const anular = async (m: (typeof movs)[number]) => {
    const esPago = m.clase === "pago";
    const ok = await confirmar({
      titulo: esPago ? "¿Anular este pago?" : "¿Anular este almuerzo?",
      mensaje: esPago
        ? `El pago de ${fmt(m.monto)} deja de contar y la deuda vuelve a subir.`
        : "La carne vuelve al inventario" +
          (m.almuerzos ? ", el almuerzo vuelve a la tiquetera" : "") +
          (m.deuda ? " y baja la deuda" : "") +
          ".",
      confirmar: "Anular",
      peligro: true,
      icono: Ban,
    });
    if (!ok) return;
    await run(() => (esPago ? anularPago(m.id) : anularAlmuerzo(m.id)), esPago ? "Pago anulado" : "Almuerzo anulado");
  };

  const anularVenta = async (id: string) => {
    const ok = await confirmar({
      titulo: "¿Anular la venta de esta tiquetera?",
      mensaje: "Deja de contar como ingreso del día en que se vendió.",
      confirmar: "Anular venta",
      peligro: true,
      icono: Ban,
    });
    if (ok) await run(() => anularTiquetera(id), "Venta anulada");
  };

  return (
    <>
      <BotonLink href="/cuentas" variante="fan" icono={ArrowLeft} className="mb-3 -ml-2">
        Cuentas
      </BotonLink>
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-bold break-words">{p.nombre}</h2>
            <div className="mt-1 flex flex-wrap gap-2">
              <Etiqueta tono="pri">{NOMBRE_TIPO[p.tipo]}</Etiqueta>
              {!p.activa && <Etiqueta>Inactiva</Etiqueta>}
            </div>
          </div>
          <Boton icono={Pencil} onClick={() => setAbierto({ d: "persona", persona: resumen })}>
            Editar
          </Boton>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {p.tipo === "fiado" ? (
            <Cifra
              etiqueta={cuenta.deuda < 0 ? "Saldo a favor" : "Debe"}
              valor={fmt(Math.abs(cuenta.deuda))}
              tono={cuenta.deuda > 0 ? "peligro" : "ok"}
            />
          ) : p.tipo === "tiquetera" ? (
            <Cifra etiqueta="Almuerzos restantes" valor={cuenta.restantes} tono={cuenta.restantes > 0 ? "pri" : "peligro"} />
          ) : (
            <Cifra etiqueta="Almuerzos hoy" valor={comioHoy} />
          )}
          <Cifra etiqueta="Almuerzos este mes" valor={almuerzosMes} />
        </div>
        <div className="mt-4">
          <AccionesPersona p={resumen} abrir={setAbierto} />
        </div>
      </div>

      {cuenta.tiqueteras.length > 0 && (
        <section className="mb-5">
          <TituloSeccion icono={Ticket}>Tiqueteras</TituloSeccion>
          <ul className="grid gap-3 md:grid-cols-2">
            {cuenta.tiqueteras.map((t) => (
              <li key={t.id} className={`card ${t.estado === "anulado" ? "opacity-60" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">
                      Comprada el {t.fecha} · {t.hora}
                    </div>
                    <div className="text-sm text-ink2">
                      {fmt(t.precio)} · <Etiqueta tono={t.metodoPago === "qr" ? "qr" : "efectivo"}>{t.metodoPago === "qr" ? "QR" : "Efectivo"}</Etiqueta>
                      {t.estado === "anulado" && (
                        <>
                          {" "}
                          <Etiqueta>Anulada</Etiqueta>
                        </>
                      )}
                    </div>
                  </div>
                  {puedeAnularTiquetera(t) && (
                    <Boton variante="pel" icono={Ban} disabled={pendiente} onClick={() => anularVenta(t.id)}>
                      Anular venta
                    </Boton>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-suave p-2">
                    <div className="text-xs text-mut">Comprados</div>
                    <b className="text-lg">{t.cantidad}</b>
                  </div>
                  <div className="rounded-lg bg-suave p-2">
                    <div className="text-xs text-mut">Usados</div>
                    <b className="text-lg">{t.usados}</b>
                  </div>
                  <div className="rounded-lg bg-suave p-2">
                    <div className="text-xs text-mut">Restantes</div>
                    <b className={`text-lg ${t.restantes <= 0 ? "text-red" : ""}`}>{t.estado === "anulado" ? 0 : t.restantes}</b>
                  </div>
                </div>
                {t.consumos.length > 0 && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-semibold text-ink2">Consumos ({t.consumos.filter((c) => c.estado === "activo").reduce((s, c) => s + c.cantidad, 0)})</summary>
                    <ul className="mt-2 divide-y divide-line text-sm">
                      {t.consumos.map((c) => (
                        <li key={c.id} className={`py-1.5 ${c.estado === "anulado" ? "text-mut line-through" : ""}`}>
                          {c.fecha} {c.hora} · {c.cantidad > 1 ? `${c.cantidad} × ` : ""}
                          {c.carneNombre ?? "—"}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-5">
        <TituloSeccion icono={ReceiptText}>Estado de cuenta</TituloSeccion>
        <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label className="lbl" htmlFor="ec-desde">
              Desde
            </label>
            <input id="ec-desde" type="date" className="inp" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} />
          </div>
          <div>
            <label className="lbl" htmlFor="ec-hasta">
              Hasta
            </label>
            <input id="ec-hasta" type="date" className="inp" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} />
          </div>
          <Boton
            icono={Printer}
            className="col-span-2 sm:col-span-1"
            onClick={() =>
              imprimir(<TicketEstadoCuenta nombre={nombreRestaurante} cuenta={cuenta} movimientos={movs} desde={desde} hasta={hasta} />)
            }
          >
            Imprimir
          </Boton>
        </div>
        {!movs.length ? (
          <EstadoVacio icono={ReceiptText} titulo="Sin movimientos en estas fechas" />
        ) : (
          <ul className="card divide-y divide-line py-1">
            {[...movs].reverse().map((m) => {
              const anulado = m.estado === "anulado";
              return (
                <li key={m.id} className="flex items-start gap-3 py-2.5">
                  <div className={`min-w-0 flex-1 ${anulado ? "text-mut" : ""}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`font-semibold ${anulado ? "line-through" : ""}`}>{m.descripcion}</span>
                      {anulado && <Etiqueta>Anulado</Etiqueta>}
                    </div>
                    <div className="text-sm text-ink2 break-words">{m.detalle}</div>
                    <div className="text-xs text-mut">
                      {m.fecha} · {m.hora}
                      {p.tipo === "fiado" && ` · Saldo ${fmt(m.saldoDeuda)}`}
                      {p.tipo === "tiquetera" && ` · Quedan ${m.saldoAlmuerzos}`}
                    </div>
                  </div>
                  {m.monto !== null && (
                    <b className={`shrink-0 ${m.clase === "pago" && !anulado ? "text-ok" : ""}`}>
                      {m.clase === "pago" ? "− " : ""}
                      {fmt(m.monto)}
                    </b>
                  )}
                  {!anulado && m.clase !== "tiquetera" && (
                    <Boton
                      variante="pel"
                      soloIcono
                      icono={Ban}
                      aria-label={`Anular ${m.descripcion.toLowerCase()} del ${m.fecha}`}
                      title="Anular"
                      disabled={pendiente}
                      onClick={() => anular(m)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Dialogos abierto={abierto} setAbierto={setAbierto} personas={[resumen]} menu={menu} valoresTiquetera={valoresTiquetera} />
    </>
  );
}
