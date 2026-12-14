"use client";
import { RotateCcw } from "lucide-react";
import { ImprimirPedido } from "@/components/boton-imprimir";
import { useConfirmar } from "@/components/confirmar";
import { Boton } from "@/components/ui";
import { useAccion } from "@/components/use-accion";
import type { Pedido } from "@/lib/datos/pedidos";
import { reabrirPedido } from "../pedidos/actions";

export function AccionesPagado({ p, nombre }: { p: Pedido; nombre: string }) {
  const { run, pendiente } = useAccion();
  const confirmar = useConfirmar();
  const reabrir = async () => {
    const ok = await confirmar({
      titulo: '¿Devolver este pedido a "en mesa"?',
      mensaje: "Deja de contar como pagado y vuelve a la lista de pedidos.",
      confirmar: "Reabrir",
      icono: RotateCcw,
    });
    if (ok) run(() => reabrirPedido(p.id));
  };
  return (
    <span className="flex gap-2">
      <ImprimirPedido p={p} nombre={nombre} soloIcono />
      <Boton icono={RotateCcw} disabled={pendiente} onClick={reabrir}>
        Reabrir
      </Boton>
    </span>
  );
}
