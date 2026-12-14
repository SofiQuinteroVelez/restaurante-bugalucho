import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { AutoImprimir } from "@/components/boton-imprimir";
import { Cargando } from "@/components/cargando";
import { getConfig } from "@/lib/datos/config";
import { hoy } from "@/lib/datos/hoy";
import { getPedidosEnMesa } from "@/lib/datos/pedidos";
import { PedidoCard } from "./pedido-card";

export const metadata = { title: "Pedidos" };

export default function Page({ searchParams }: PageProps<"/pedidos">) {
  return (
    <>
      <AutoRefresh ms={5000} />
      <Suspense fallback={<Cargando />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/pedidos">["searchParams"] }) {
  const f = await hoy();
  const [pedidos, cfg, sp] = await Promise.all([getPedidosEnMesa(), getConfig(), searchParams]);
  const aImprimir = pedidos.find((p) => p.id === sp.imprimir);
  const enMesa = pedidos.filter((p) => p.tipo !== "domicilio");
  const domicilios = pedidos.filter((p) => p.tipo === "domicilio");
  return (
    <>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="my-1.5 text-xl font-bold">En mesa ({enMesa.length})</h2>
        <Link href="/pedidos/nuevo" className="btn primary big">
          + Nuevo pedido
        </Link>
      </div>
      {!enMesa.length && <p className="empty">No hay pedidos en mesa.</p>}
      {enMesa.map((p) => (
        <PedidoCard key={p.id} p={p} hoy={f} nombre={cfg.nombre} />
      ))}
      <h2 className="mt-5 mb-2 text-xl font-bold">Domicilios ({domicilios.length})</h2>
      {!domicilios.length && <p className="empty">No hay domicilios pendientes.</p>}
      {domicilios.map((p) => (
        <PedidoCard key={p.id} p={p} hoy={f} nombre={cfg.nombre} />
      ))}
      {aImprimir && <AutoImprimir key={aImprimir.id} p={aImprimir} nombre={cfg.nombre} />}
    </>
  );
}
