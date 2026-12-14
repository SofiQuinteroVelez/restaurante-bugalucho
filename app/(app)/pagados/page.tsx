import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { ResumenPedido } from "@/components/resumen-pedido";
import { SelectorFecha } from "@/components/selector-fecha";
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
      <h2 className="my-2 text-xl font-bold">Pagados</h2>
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
      <div className="card">
        <div className="kv">
          <span>Efectivo ({v.nEf})</span>
          <b>{fmt(v.ef)}</b>
        </div>
        <div className="kv">
          <span>QR ({v.nQr})</span>
          <b>{fmt(v.qr)}</b>
        </div>
        <div className="kv">
          <span>Total vendido</span>
          <b>{fmt(v.total)}</b>
        </div>
        <div className="kv text-sm text-mut">
          <span>De ese total, domicilios ({dom.n})</span>
          <span>{fmt(dom.total)}</span>
        </div>
        <div className="kv text-sm text-mut">
          <span>Recargos de domicilio</span>
          <span>{fmt(dom.recargos)}</span>
        </div>
      </div>
      {!pagados.length && <p className="empty">No hay pedidos pagados en esta fecha.</p>}
      {pagados.map((p) => (
        <div key={p.id} className="card">
          <div className="mb-2 flex items-center justify-between gap-2">
            <b>
              {p.tipo === "domicilio" ? (
                <>
                  <span className="pill mr-1.5 align-middle">Domicilio</span>
                  {p.cliente}
                </>
              ) : (
                <>Mesa {p.mesa}</>
              )}{" "}
              <small>#{p.num}</small>
            </b>
            <span className={`pill ${p.metodoPago === "qr" ? "qr" : "ef"}`}>
              {p.metodoPago === "qr" ? "QR" : "Efectivo"} · {p.horaPago}
            </span>
          </div>
          <ResumenPedido p={p} />
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="tot">{fmt(p.total)}</span>
            <AccionesPagado p={p} nombre={cfg.nombre} />
          </div>
        </div>
      ))}
    </>
  );
}
