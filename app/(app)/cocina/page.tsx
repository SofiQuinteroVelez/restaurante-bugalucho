import { ChefHat } from "lucide-react";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { Cargando } from "@/components/cargando";
import { TituloPagina } from "@/components/ui";
import { getNombresUltimoDia, getStock } from "@/lib/datos/cocina";
import { hoy } from "@/lib/datos/hoy";
import { CocinaPanel } from "./cocina-panel";

export const metadata = { title: "Cocina" };

export default function Page() {
  return (
    <>
      <TituloPagina icono={ChefHat}>Cocina · carnes de hoy</TituloPagina>
      <AutoRefresh ms={5000} />
      <Suspense fallback={<Cargando />}>
        <Contenido />
      </Suspense>
    </>
  );
}

async function Contenido() {
  const f = await hoy();
  const stock = await getStock(f);
  const hayAnterior = !stock.length && (await getNombresUltimoDia(f)).length > 0;
  return <CocinaPanel stock={stock} hayAnterior={hayAnterior} />;
}
