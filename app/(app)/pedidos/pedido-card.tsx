"use client";
import { Ban, Banknote, Bike, Clock, Pencil } from "lucide-react";
import { useState } from "react";
import { ImprimirPedido } from "@/components/boton-imprimir";
import { useConfirmar } from "@/components/confirmar";
import { ResumenPedido } from "@/components/resumen-pedido";
import { Boton, BotonLink, Etiqueta } from "@/components/ui";
import { useAccion } from "@/components/use-accion";
import type { Pedido } from "@/lib/datos/pedidos";
import { fmt } from "@/lib/negocio/dinero";
import { etiquetaPedido } from "@/lib/negocio/pedido";
import { anularPedido } from "./actions";
import { CobroDialogo } from "./cobro-dialogo";

export function PedidoCard({ p, hoy, nombre }: { p: Pedido; hoy: string; nombre: string }) {
  const { run, pendiente } = useAccion();
  const confirmar = useConfirmar();
  const [cobrando, setCobrando] = useState(false);
  const anular = async () => {
    const ok = await confirmar({
      titulo: `¿Anular el pedido (${etiquetaPedido(p)})?`,
      mensaje: "Las carnes vuelven al inventario. Esto no se puede deshacer.",
      confirmar: "Anular pedido",
      cancelar: "No, volver",
      peligro: true,
      icono: Ban,
    });
    if (ok) run(() => anularPedido(p.id), "Pedido anulado");
  };
  return (
    <article className="card flex flex-col">
      <header className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {p.tipo === "domicilio" ? (
            <>
              <Etiqueta tono="domicilio" icono={Bike}>
                Domicilio
              </Etiqueta>
              <h3 className="mt-1.5 text-lg leading-snug font-bold break-words">{p.cliente}</h3>
            </>
          ) : (
            <h3 className="text-xl font-bold">Mesa {p.mesa}</h3>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1 text-sm text-mut">
          <Clock size={14} aria-hidden />
          <span>
            #{p.num} · {p.hora}
            {p.fecha !== hoy && ` · ${p.fecha}`}
          </span>
        </div>
      </header>
      <ResumenPedido p={p} />
      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <span className="text-sm font-medium text-mut">Total</span>
        <span className="text-2xl font-bold tracking-tight">{fmt(p.total)}</span>
      </div>
      <div className="mt-3 grid grid-cols-[1fr_auto_auto_auto] gap-2">
        <Boton variante="ok" grande icono={Banknote} onClick={() => setCobrando(true)}>
          Cobrar
        </Boton>
        <ImprimirPedido p={p} nombre={nombre} soloIcono />
        <BotonLink
          href={`/pedidos/${p.id}/editar`}
          icono={Pencil}
          soloIcono
          aria-label={`Editar o agregar al pedido #${p.num}`}
          title="Editar / agregar"
        />
        <Boton
          variante="pel"
          icono={Ban}
          soloIcono
          aria-label={`Anular pedido #${p.num}`}
          title="Anular"
          disabled={pendiente}
          onClick={anular}
        />
      </div>
      {cobrando && <CobroDialogo p={p} onCerrar={() => setCobrando(false)} />}
    </article>
  );
}
