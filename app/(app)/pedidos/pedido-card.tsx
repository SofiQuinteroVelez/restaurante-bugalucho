"use client";
import Link from "next/link";
import { useState } from "react";
import { ImprimirPedido } from "@/components/boton-imprimir";
import { ResumenPedido } from "@/components/resumen-pedido";
import { useAccion } from "@/components/use-accion";
import type { Pedido } from "@/lib/datos/pedidos";
import { fmt } from "@/lib/negocio/dinero";
import { etiquetaPedido } from "@/lib/negocio/pedido";
import { anularPedido } from "./actions";
import { CobroDialogo } from "./cobro-dialogo";

export function PedidoCard({ p, hoy, nombre }: { p: Pedido; hoy: string; nombre: string }) {
  const { run, pendiente } = useAccion();
  const [cobrando, setCobrando] = useState(false);
  return (
    <div className="card">
      <div className="mb-2 flex items-center justify-between gap-2">
        {p.tipo === "domicilio" ? (
          <b className="text-lg">
            <span className="pill mr-1.5 align-middle">Domicilio</span>
            {p.cliente}
          </b>
        ) : (
          <b className="text-lg">Mesa {p.mesa}</b>
        )}
        <small>
          #{p.num} · {p.hora}
          {p.fecha !== hoy && ` · ${p.fecha}`}
        </small>
      </div>
      <ResumenPedido p={p} />
      <div className="mt-2 tot">{fmt(p.total)}</div>
      <div className="acts">
        <button className="btn ok" onClick={() => setCobrando(true)}>
          Cobrar
        </button>
        <ImprimirPedido p={p} nombre={nombre} />
        <Link href={`/pedidos/${p.id}/editar`} className="btn">
          Editar / agregar
        </Link>
        <button
          className="btn danger"
          disabled={pendiente}
          onClick={() => {
            if (confirm(`¿Anular el pedido (${etiquetaPedido(p)})? Las carnes vuelven al inventario.`))
              run(() => anularPedido(p.id), "Pedido anulado");
          }}
        >
          Anular
        </button>
      </div>
      {cobrando && <CobroDialogo p={p} onCerrar={() => setCobrando(false)} />}
    </div>
  );
}
