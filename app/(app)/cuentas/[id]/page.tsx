import { Users } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { TituloPagina } from "@/components/ui";
import { getConfig } from "@/lib/datos/config";
import { getContextoCuentas, getCuentaPersona } from "@/lib/datos/cuentas";
import { hoy } from "@/lib/datos/hoy";
import { DetallePersona } from "./detalle-persona";

export const metadata = { title: "Cuenta" };

export default function Page({ params }: PageProps<"/cuentas/[id]">) {
  return (
    <>
      <TituloPagina icono={Users}>Cuenta</TituloPagina>
      <Suspense fallback={<Cargando />}>
        <Contenido params={params} />
      </Suspense>
    </>
  );
}

async function Contenido({ params }: { params: PageProps<"/cuentas/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const f = await hoy();
  const [cuenta, ctx, cfg] = await Promise.all([getCuentaPersona(id), getContextoCuentas(f), getConfig()]);
  if (!cuenta) notFound();
  return <DetallePersona cuenta={cuenta} hoy={f} nombreRestaurante={cfg.nombre} {...ctx} />;
}
