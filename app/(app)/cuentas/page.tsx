import { Users } from "lucide-react";
import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { TituloPagina } from "@/components/ui";
import { getContextoCuentas, getPersonas } from "@/lib/datos/cuentas";
import { hoy } from "@/lib/datos/hoy";
import { PanelCuentas } from "./panel-cuentas";
import { SubNavCuentas } from "./sub-nav";

export const metadata = { title: "Cuentas" };

export default function Page() {
  return (
    <>
      <TituloPagina icono={Users}>Cuentas</TituloPagina>
      <SubNavCuentas />
      <Suspense fallback={<Cargando />}>
        <Contenido />
      </Suspense>
    </>
  );
}

async function Contenido() {
  const f = await hoy();
  const [personas, ctx] = await Promise.all([getPersonas(f), getContextoCuentas(f)]);
  return <PanelCuentas personas={personas} menu={ctx.menu} valoresTiquetera={ctx.valoresTiquetera} />;
}
