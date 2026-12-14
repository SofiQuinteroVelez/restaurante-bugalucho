"use client";
import { ImprimirPedido } from "@/components/boton-imprimir";
import { useAccion } from "@/components/use-accion";
import type { Pedido } from "@/lib/datos/pedidos";
import { reabrirPedido } from "../pedidos/actions";

export function AccionesPagado({ p, nombre }: { p: Pedido; nombre: string }) {
  const { run, pendiente } = useAccion();
  return (
    <span className="flex gap-1.5">
      <ImprimirPedido p={p} nombre={nombre} className="btn sm" texto="🖨" />
      <button
        className="btn sm"
        disabled={pendiente}
        onClick={() => {
          if (confirm('¿Devolver este pedido a "en mesa"?')) run(() => reabrirPedido(p.id));
        }}
      >
        Reabrir
      </button>
    </span>
  );
}
