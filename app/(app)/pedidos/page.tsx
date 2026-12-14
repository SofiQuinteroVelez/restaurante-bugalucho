import { Bike, ClipboardList, Plus, Utensils } from "lucide-react";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { AutoImprimir } from "@/components/boton-imprimir";
import { Cargando } from "@/components/cargando";
import { BotonLink, EstadoVacio, TituloPagina, TituloSeccion } from "@/components/ui";
import { getConfig } from "@/lib/datos/config";
import { hoy } from "@/lib/datos/hoy";
import { getPedidosEnMesa } from "@/lib/datos/pedidos";
import { PedidoCard } from "./pedido-card";

export const metadata = { title: "Pedidos" };

export default function Page({ searchParams }: PageProps<"/pedidos">) {
  return (
    <>
      <AutoRefresh ms={5000} />
      <TituloPagina
        icono={ClipboardList}
        acciones={
          <BotonLink href="/pedidos/nuevo" variante="pri" grande icono={Plus}>
            Nuevo pedido
          </BotonLink>
        }
      >
        Pedidos
      </TituloPagina>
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
      <TituloSeccion icono={Utensils}>En mesa ({enMesa.length})</TituloSeccion>
      {!enMesa.length && <EstadoVacio icono={Utensils} titulo="No hay pedidos en mesa" />}
      <div className="grid items-start gap-x-4 md:grid-cols-2">
        {enMesa.map((p) => (
          <PedidoCard key={p.id} p={p} hoy={f} nombre={cfg.nombre} />
        ))}
      </div>
      <TituloSeccion icono={Bike} className="mt-6">
        Domicilios ({domicilios.length})
      </TituloSeccion>
      {!domicilios.length && <EstadoVacio icono={Bike} titulo="No hay domicilios pendientes" />}
      <div className="grid items-start gap-x-4 md:grid-cols-2">
        {domicilios.map((p) => (
          <PedidoCard key={p.id} p={p} hoy={f} nombre={cfg.nombre} />
        ))}
      </div>
      {aImprimir && <AutoImprimir key={aImprimir.id} p={aImprimir} nombre={cfg.nombre} />}
    </>
  );
}
