"use client";
import { Printer } from "lucide-react";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { DatosCierre } from "@/lib/datos/cierre";
import type { Pedido } from "@/lib/datos/pedidos";
import { useImprimir } from "./impresion";
import { TicketCierre, TicketPedido } from "./tickets";
import { Boton } from "./ui";

/** Imprime el ticket de un pedido. `soloIcono` lo muestra como botón cuadrado con aria-label. */
export function ImprimirPedido({ p, nombre, soloIcono }: { p: Pedido; nombre: string; soloIcono?: boolean }) {
  const imprimir = useImprimir();
  return (
    <Boton
      icono={Printer}
      soloIcono={soloIcono}
      aria-label={soloIcono ? `Imprimir pedido #${p.num}` : undefined}
      onClick={() => imprimir(<TicketPedido p={p} nombre={nombre} />)}
    >
      {!soloIcono && "Imprimir"}
    </Boton>
  );
}

export function ImprimirCierre({ d }: { d: DatosCierre }) {
  const imprimir = useImprimir();
  return (
    <Boton variante="pri" grande icono={Printer} className="w-full sm:w-auto" onClick={() => imprimir(<TicketCierre d={d} />)}>
      Imprimir cierre
    </Boton>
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
