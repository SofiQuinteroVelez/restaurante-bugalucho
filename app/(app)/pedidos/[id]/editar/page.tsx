import { ArrowLeft, ClipboardX } from "lucide-react";
import { Suspense } from "react";
import { z } from "zod";
import { Cargando } from "@/components/cargando";
import { BotonLink, EstadoVacio } from "@/components/ui";
import { getContextoPedido } from "@/lib/datos/contexto-pedido";
import { getPedido } from "@/lib/datos/pedidos";
import { FormularioPedido } from "../../formulario-pedido";

export const metadata = { title: "Editar pedido" };

export default function Page({ params }: PageProps<"/pedidos/[id]/editar">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pedido = z.uuid().safeParse(id).success ? await getPedido(id) : null;
  if (!pedido || pedido.estado !== "mesa") {
    return (
      <EstadoVacio icono={ClipboardX} titulo="Este pedido ya no está en mesa">
        <BotonLink href="/pedidos" icono={ArrowLeft} className="mt-3">
          Volver a pedidos
        </BotonLink>
      </EstadoVacio>
    );
  }
  const { ctx, stock } = await getContextoPedido(pedido.fecha, pedido);
  // Los desayunos con carne vienen en una línea por unidad: se suman y se arma su lista de carnes.
  const items: Record<string, number> = {};
  const carnesItems: Record<string, (string | null)[]> = {};
  const conCarne = new Set(ctx.catalogo.filter((c) => c.llevaCarne).map((c) => c.id));
  for (const x of [...pedido.desayunos, ...pedido.adiciones]) {
    if (!x.menuItemId) continue;
    items[x.menuItemId] = (items[x.menuItemId] ?? 0) + x.cant;
    if (x.carneNombre !== null || conCarne.has(x.menuItemId)) {
      (carnesItems[x.menuItemId] ??= []).push(...Array<string | null>(x.cant).fill(x.carneDiaId));
    }
  }
  return (
    <FormularioPedido
      pedidoId={pedido.id}
      ctx={ctx}
      stock={stock}
      inicial={{
        tipo: pedido.tipo,
        mesa: pedido.mesa,
        cliente: pedido.cliente ?? "",
        platos: pedido.platos.map((x) => ({
          id: x.id,
          sopa: x.sopa,
          principio: x.principio,
          carneDiaId: x.carneDiaId,
          jugo: x.jugo,
          notas: x.notas,
        })),
        items,
        carnesItems,
      }}
    />
  );
}
