import { Banknote, Beef, Bike, Calculator, QrCode, Receipt, Ticket, Users } from "lucide-react";
import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { ImprimirCierre } from "@/components/boton-imprimir";
import { SelectorFecha } from "@/components/selector-fecha";
import { Aviso, Cifra, TituloPagina, TituloSeccion } from "@/components/ui";
import { getDatosCierre } from "@/lib/datos/cierre";
import { fechaElegida } from "@/lib/datos/hoy";
import { fmt } from "@/lib/negocio/dinero";
import { textoVendidas } from "@/lib/negocio/stock";
import { CasillaSemanales } from "./casilla-semanales";

export const metadata = { title: "Cierre del día" };

export default function Page({ searchParams }: PageProps<"/cierre">) {
  return (
    <>
      <TituloPagina icono={Calculator}>Cierre del día</TituloPagina>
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
  const cu = d.cuentas;
  return (
    <>
      <SelectorFecha fecha={f} />
      {d.pendientes.length > 0 && (
        <Aviso>
          Hay {d.pendientes.length} pedido(s) todavía en mesa sin cobrar (
          {d.pendientes.map((p) => p.etiqueta).join(", ")}). No están incluidos en las ventas.
        </Aviso>
      )}

      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <Cifra
          etiqueta="Efectivo que debe haber"
          valor={fmt(c.esperado)}
          icono={Banknote}
          tono={c.esperado < 0 ? "peligro" : "ok"}
          grande
        />
        <Cifra etiqueta="Total en QR" valor={fmt(c.qrTotal)} icono={QrCode} tono="qr" grande />
      </div>

      <section className="card py-1">
        <h2 className="sr-only">Cómo se calcula el efectivo</h2>
        <div className="kv">
          <span>Ventas en efectivo ({c.nEf})</span>
          <b>{fmt(c.ef)}</b>
        </div>
        <div className="kv">
          <span>Tiqueteras y pagos de cuentas en efectivo</span>
          <b>{fmt(c.cuentasEf)}</b>
        </div>
        <div className="kv">
          <span>Gastos diarios</span>
          <b className="text-red">− {fmt(c.gD)}</b>
        </div>
        <div className="kv">
          <span>Gastos semanales {sem ? "" : "(no descontados)"}</span>
          <b className={sem ? "text-red" : "text-mut"}>
            {sem ? "− " : ""}
            {fmt(c.gS)}
          </b>
        </div>
        <div className="border-b border-line">
          <CasillaSemanales valor={sem} />
        </div>
        <div className="kv text-lg">
          <span className="font-semibold">Efectivo que debe haber</span>
          <b className={c.esperado < 0 ? "text-red" : "text-ok"}>{fmt(c.esperado)}</b>
        </div>
      </section>

      <section className="card py-1">
        <h2 className="sr-only">Cómo se calcula el QR</h2>
        <div className="kv">
          <span>Ventas por QR ({c.nQr})</span>
          <b>{fmt(c.qr)}</b>
        </div>
        <div className="kv">
          <span>Tiqueteras y pagos de cuentas por QR</span>
          <b>{fmt(c.cuentasQr)}</b>
        </div>
        <div className="kv text-lg">
          <span className="font-semibold">Total en QR</span>
          <b className="text-qr">{fmt(c.qrTotal)}</b>
        </div>
      </section>

      <section className="card py-1">
        <h2 className="sr-only">Ventas del día</h2>
        <div className="kv text-lg">
          <span className="flex items-center gap-2 font-semibold">
            <Receipt size={20} className="text-mut" aria-hidden />
            Total ventas del día
          </span>
          <b>{fmt(c.total)}</b>
        </div>
        <div className="kv text-sm text-ink2">
          <span className="flex items-center gap-2">
            <Bike size={16} className="text-mut" aria-hidden />
            De ese total, domicilios ({d.domicilios.n})
          </span>
          <span className="font-semibold">{fmt(d.domicilios.total)}</span>
        </div>
        <div className="kv text-sm text-ink2">
          <span className="pl-6">Recargos de domicilio</span>
          <span className="font-semibold">{fmt(d.domicilios.recargos)}</span>
        </div>
        <div className="kv">
          <span className="flex items-center gap-2">
            <Ticket size={20} className="text-mut" aria-hidden />
            Tiqueteras y pagos de cuentas
          </span>
          <b>{fmt(cu.ingresos.total)}</b>
        </div>
        <div className="kv text-sm text-ink2">
          <span className="pl-7">
            Efectivo {fmt(cu.ingresos.ef)} · QR {fmt(cu.ingresos.qr)}
          </span>
          <span>
            {cu.ingresos.nTiqueteras} tiquetera{cu.ingresos.nTiqueteras === 1 ? "" : "s"} · {cu.ingresos.nPagos} pago
            {cu.ingresos.nPagos === 1 ? "" : "s"}
          </span>
        </div>
        <div className="kv text-lg">
          <span className="font-semibold">Total ingresos del día</span>
          <b className="text-pri-hover">{fmt(c.ingresos)}</b>
        </div>
      </section>

      <section className="card py-1">
        <TituloSeccion icono={Users} className="mt-3">
          Cuentas del día
        </TituloSeccion>
        <div className="kv">
          <span>Almuerzos de trabajadores</span>
          <b>{cu.almuerzos.trabajador.n}</b>
        </div>
        <div className="kv">
          <span>Almuerzos de tiquetera</span>
          <b>{cu.almuerzos.tiquetera.n}</b>
        </div>
        <div className="kv">
          <span>Fiados del día ({cu.almuerzos.fiado.n})</span>
          <b>{fmt(cu.almuerzos.fiado.valor)}</b>
        </div>
        <div className="kv">
          <span>Deuda total pendiente (todas las cuentas)</span>
          <b className={cu.deudaTotal > 0 ? "text-red" : ""}>{fmt(cu.deudaTotal)}</b>
        </div>
        <p className="pb-3 text-sm text-mut">Los fiados no son ingreso hasta que se pagan.</p>
      </section>

      {d.carnes.length > 0 && (
        <section className="card">
          <TituloSeccion icono={Beef}>Carnes</TituloSeccion>
          {d.carnes.map((x) => (
            <div key={x.id} className="kv">
              <span className="font-medium">{x.nombre}</span>
              <span className="text-right text-sm text-ink2">
                {textoVendidas(x)} de {x.inicial} · sobran {x.quedan}
              </span>
            </div>
          ))}
        </section>
      )}
      <ImprimirCierre d={d} />
    </>
  );
}
