import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { ImprimirCierre } from "@/components/boton-imprimir";
import { SelectorFecha } from "@/components/selector-fecha";
import { getDatosCierre } from "@/lib/datos/cierre";
import { fechaElegida } from "@/lib/datos/hoy";
import { fmt } from "@/lib/negocio/dinero";
import { textoVendidas } from "@/lib/negocio/stock";
import { CasillaSemanales } from "./casilla-semanales";

export const metadata = { title: "Cierre del día" };

export default function Page({ searchParams }: PageProps<"/cierre">) {
  return (
    <>
      <h2 className="my-2 text-xl font-bold">Cierre del día</h2>
      <Suspense fallback={<Cargando />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/cierre">["searchParams"] }) {
  const f = await fechaElegida(searchParams);
  const d = await getDatosCierre(f);
  const c = d.cierre;
  const sem = d.semanalesEnCierre;
  return (
    <>
      <SelectorFecha fecha={f} />
      {d.pendientes.length > 0 && (
        <div className="warn">
          ⚠ Hay {d.pendientes.length} pedido(s) todavía en mesa sin cobrar (
          {d.pendientes.map((p) => p.etiqueta).join(", ")}). No están incluidos en las ventas.
        </div>
      )}
      <div className="card">
        <div className="kv">
          <span>Ventas en efectivo ({c.nEf})</span>
          <b>{fmt(c.ef)}</b>
        </div>
        <div className="kv">
          <span>Gastos diarios</span>
          <b>− {fmt(c.gD)}</b>
        </div>
        <div className="kv">
          <span>Gastos semanales {sem ? "" : "(no descontados)"}</span>
          <b>
            {sem ? "− " : ""}
            {fmt(c.gS)}
          </b>
        </div>
        <CasillaSemanales valor={sem} />
        <div className="kv hl">
          <span>Efectivo que debe haber</span>
          <b>{fmt(c.esperado)}</b>
        </div>
      </div>
      <div className="card">
        <div className="kv hl" style={{ background: "#dbeafe" }}>
          <span>Total en QR ({c.nQr})</span>
          <b>{fmt(c.qr)}</b>
        </div>
        <div className="kv">
          <span>Total ventas del día</span>
          <b>{fmt(c.total)}</b>
        </div>
        <div className="kv text-sm text-mut">
          <span>De ese total, domicilios ({d.domicilios.n})</span>
          <span>{fmt(d.domicilios.total)}</span>
        </div>
        <div className="kv text-sm text-mut">
          <span>Recargos de domicilio</span>
          <span>{fmt(d.domicilios.recargos)}</span>
        </div>
      </div>
      {d.carnes.length > 0 && (
        <div className="card">
          <h3 className="font-bold">Carnes</h3>
          {d.carnes.map((x) => (
            <div key={x.id} className="kv">
              <span>{x.nombre}</span>
              <span className="text-right">
                {textoVendidas(x)} de {x.inicial} · sobran {x.quedan}
              </span>
            </div>
          ))}
        </div>
      )}
      <ImprimirCierre d={d} />
    </>
  );
}
