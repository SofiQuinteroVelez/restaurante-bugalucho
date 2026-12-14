"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { DatosCierre } from "@/lib/datos/cierre";
import type { Pedido } from "@/lib/datos/pedidos";
import { useImprimir } from "./impresion";
import { TicketCierre, TicketPedido } from "./tickets";

export function ImprimirPedido({ p, nombre, className = "btn", texto = "🖨 Imprimir" }: { p: Pedido; nombre: string; className?: string; texto?: string }) {
  const imprimir = useImprimir();
  return (
    <button className={className} aria-label="Imprimir" onClick={() => imprimir(<TicketPedido p={p} nombre={nombre} />)}>
      {texto}
    </button>
  );
}

export function ImprimirCierre({ d }: { d: DatosCierre }) {
  const imprimir = useImprimir();
  return (
    <button className="btn primary big" onClick={() => imprimir(<TicketCierre d={d} />)}>
      🖨 Imprimir cierre
    </button>
  );
}

/** Imprime un pedido apenas carga la lista (después de "Guardar e imprimir") y limpia la URL. */
export function AutoImprimir({ p, nombre }: { p: Pedido; nombre: string }) {
  const imprimir = useImprimir();
  const router = useRouter();
  const hecho = useRef(false);
  useEffect(() => {
    if (hecho.current) return;
    hecho.current = true;
    imprimir(<TicketPedido p={p} nombre={nombre} />);
    router.replace("/pedidos");
  }, [imprimir, router, p, nombre]);
  return null;
}
