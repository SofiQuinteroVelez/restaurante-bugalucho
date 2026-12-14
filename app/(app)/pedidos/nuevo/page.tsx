import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { getContextoPedido } from "@/lib/datos/contexto-pedido";
import { hoy } from "@/lib/datos/hoy";
import { FormularioPedido } from "../formulario-pedido";

export const metadata = { title: "Nuevo pedido" };

export default function Page() {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const f = await hoy();
  const { ctx, stock } = await getContextoPedido(f);
  return (
    <FormularioPedido
      ctx={ctx}
      stock={stock}
      inicial={{ mesa: "", platos: [{ sopa: null, principio: null, carneDiaId: null, jugo: null, notas: "" }], items: {} }}
    />
  );
}
