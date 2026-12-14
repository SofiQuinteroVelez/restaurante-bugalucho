"use client";
import type { LucideIcon } from "lucide-react";
import { Banknote, CircleCheck, QrCode } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { Boton, Campo, ICONO } from "@/components/ui";
import { useAccion } from "@/components/use-accion";
import type { Pedido } from "@/lib/datos/pedidos";
import { vuelto, type MetodoPago } from "@/lib/negocio/cierre";
import { fmt, leerPesos } from "@/lib/negocio/dinero";
import { etiquetaPedido } from "@/lib/negocio/pedido";
import { cobrarPedido } from "./actions";

export function CobroDialogo({ p, onCerrar }: { p: Pedido; onCerrar: () => void }) {
  const { run, pendiente } = useAccion();
  const [metodo, setMetodo] = useState<MetodoPago>("efectivo");
  const [recibidoTxt, setRecibidoTxt] = useState("");
  const recibido = leerPesos(recibidoTxt);
  const v = vuelto(p.total, recibido);

  const confirmar = async () => {
    const r = await run(
      () => cobrarPedido({ id: p.id, metodo, recibido: metodo === "efectivo" ? recibido : null }),
      "Pagado",
    );
    if (r.ok) onCerrar();
  };

  const seg = (m: MetodoPago, txt: string, Icono: LucideIcon, activo: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={metodo === m}
      className={`flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 font-semibold transition-colors duration-150 ${
        metodo === m ? activo : "border-line bg-card text-ink2 hover:border-borde"
      }`}
      onClick={() => setMetodo(m)}
    >
      <Icono size={ICONO} aria-hidden />
      {txt}
    </button>
  );

  return (
    <Modal titulo={`Cobrar ${etiquetaPedido(p)}`} icono={Banknote} onCerrar={onCerrar}>
      <div className="mb-4 rounded-xl bg-suave px-4 py-3">
        <div className="text-sm font-medium text-mut">Total a cobrar</div>
        <div className="text-4xl font-bold tracking-tight">{fmt(p.total)}</div>
      </div>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Forma de pago">
        {seg("efectivo", "Efectivo", Banknote, "border-ok bg-ok-suave text-ok")}
        {seg("qr", "QR", QrCode, "border-qr bg-qr-suave text-qr")}
      </div>
      {metodo === "efectivo" && (
        <Campo etiqueta="Recibido (opcional)" htmlFor="recibido">
          <input
            id="recibido"
            className="inp big-in"
            inputMode="numeric"
            placeholder="$0"
            value={recibidoTxt}
            onChange={(e) => setRecibidoTxt(e.target.value)}
          />
          {v && (
            <div
              className={`mt-2 rounded-lg px-3 py-2 text-lg font-bold ${
                v.tipo === "vuelto" ? "bg-ok-suave text-ok" : "bg-red-suave text-red"
              }`}
            >
              {v.tipo === "vuelto" ? `Vuelto: ${fmt(v.monto)}` : `Faltan ${fmt(v.monto)}`}
            </div>
          )}
        </Campo>
      )}
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
        <Boton onClick={onCerrar}>Cancelar</Boton>
        <Boton variante="ok" grande icono={CircleCheck} className="flex-1" disabled={pendiente} data-autofocus onClick={confirmar}>
          Marcar pagado
        </Boton>
      </div>
    </Modal>
  );
}
