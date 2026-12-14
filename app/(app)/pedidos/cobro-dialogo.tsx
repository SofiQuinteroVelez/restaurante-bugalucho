"use client";
import { useState } from "react";
import { Modal } from "@/components/modal";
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
      "Pagado ✔",
    );
    if (r.ok) onCerrar();
  };

  const seg = (m: MetodoPago, txt: string) => (
    <button
      className={`rounded-[10px] border-2 p-3.5 font-bold ${
        metodo === m ? "border-pri bg-[#fff7ed] text-pri2" : "border-borde bg-white"
      }`}
      onClick={() => setMetodo(m)}
    >
      {txt}
    </button>
  );

  return (
    <Modal onCerrar={onCerrar}>
      <h3 className="text-base font-bold">Cobrar {etiquetaPedido(p)}</h3>
      <div className="my-1.5 text-[34px] font-extrabold">{fmt(p.total)}</div>
      <div className="my-2.5 grid grid-cols-2 gap-2">
        {seg("efectivo", "Efectivo")}
        {seg("qr", "QR")}
      </div>
      {metodo === "efectivo" && (
        <div>
          <label className="lbl" htmlFor="recibido">
            Recibido (opcional)
          </label>
          <input
            id="recibido"
            className="inp"
            inputMode="numeric"
            value={recibidoTxt}
            onChange={(e) => setRecibidoTxt(e.target.value)}
          />
          {v && (
            <div className="mt-1.5 font-bold">
              {v.tipo === "vuelto" ? `Vuelto: ${fmt(v.monto)}` : `Faltan ${fmt(v.monto)}`}
            </div>
          )}
        </div>
      )}
      <div className="acts">
        <button className="btn ok big flex-1" disabled={pendiente} onClick={confirmar}>
          Marcar pagado
        </button>
        <button className="btn" onClick={onCerrar}>
          Cancelar
        </button>
      </div>
    </Modal>
  );
}
