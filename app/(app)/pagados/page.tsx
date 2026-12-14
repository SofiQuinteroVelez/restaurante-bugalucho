import { Banknote, Bike, CircleCheck, QrCode, Receipt } from "lucide-react";
import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { ResumenPedido } from "@/components/resumen-pedido";
import { SelectorFecha } from "@/components/selector-fecha";
import { Cifra, EstadoVacio, Etiqueta, TituloPagina } from "@/components/ui";
import { getConfig } from "@/lib/datos/config";
import { fechaElegida } from "@/lib/datos/hoy";
import { getPagados } from "@/lib/datos/pedidos";
import { resumenDomicilios, resumenVentas } from "@/lib/negocio/cierre";
import { fmt } from "@/lib/negocio/dinero";
import { AccionesPagado } from "./acciones-pagado";

export const metadata = { title: "Pagados" };

export default function Page({ searchParams }: PageProps<"/pagados">) {
  return (
    <>
      <TituloPagina icono={CircleCheck}>Pagados</TituloPagina>
      <Suspense fallback={<Cargando />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/pagados">["searchParams"] }) {
  const f = await fechaElegida(searchParams);
  const [pagados, cfg] = await Promise.all([getPagados(f), getConfig()]);
  const v = resumenVentas(pagados);
  const dom = resumenDomicilios(pagados);
  return (
    <>
      <SelectorFecha fecha={f} />
      <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
        <Cifra etiqueta={`Efectivo (${v.nEf})`} valor={fmt(v.ef)} icono={Banknote} tono="ok" />
        <Cifra etiqueta={`QR (${v.nQr})`} valor={fmt(v.qr)} icono={QrCode} tono="qr" />
        <Cifra etiqueta="Total vendido" valor={fmt(v.total)} icono={Receipt} tono="pri" />
      </div>
      <div className="card py-1">
        <div className="kv text-sm text-ink2">
          <span className="flex items-center gap-2">
            <Bike size={16} className="text-mut" aria-hidden />
            De ese total, domicilios ({dom.n})
          </span>
          <span className="font-semibold">{fmt(dom.total)}</span>
        </div>
        <div className="kv text-sm text-ink2">
          <span className="pl-6">Recargos de domicilio</span>
          <span className="font-semibold">{fmt(dom.recargos)}</span>
        </div>
      </div>
      {!pagados.length && <EstadoVacio icono={Receipt} titulo="No hay pedidos pagados en esta fecha" />}
      <div className="grid gap-x-4 md:grid-cols-2">
        {pagados.map((p) => (
          <article key={p.id} className="card flex flex-col">
            <header className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                {p.tipo === "domicilio" ? (
                  <>
                    <Etiqueta tono="domicilio" icono={Bike}>
                      Domicilio
                    </Etiqueta>
                    <h3 className="mt-1.5 leading-snug font-bold break-words">
                      {p.cliente} <span className="font-normal text-mut">#{p.num}</span>
                    </h3>
                  </>
                ) : (
                  <h3 className="text-lg font-bold">
                    Mesa {p.mesa} <span className="text-base font-normal text-mut">#{p.num}</span>
                  </h3>
                )}
              </div>
              <Etiqueta tono={p.metodoPago === "qr" ? "qr" : "efectivo"} icono={p.metodoPago === "qr" ? QrCode : Banknote}>
                {p.metodoPago === "qr" ? "QR" : "Efectivo"} · {p.horaPago}
              </Etiqueta>
            </header>
            <ResumenPedido p={p} />
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
              <span className="text-xl font-bold tracking-tight">{fmt(p.total)}</span>
              <AccionesPagado p={p} nombre={cfg.nombre} />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
