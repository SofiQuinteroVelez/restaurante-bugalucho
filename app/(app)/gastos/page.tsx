import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { SelectorFecha } from "@/components/selector-fecha";
import { getGastos, getSemanales } from "@/lib/datos/gastos";
import { fechaElegida } from "@/lib/datos/hoy";
import { totalesGastos } from "@/lib/negocio/cierre";
import { fmt } from "@/lib/negocio/dinero";
import { lunesDe, sumarDias } from "@/lib/negocio/fechas";
import { EliminarGasto, NuevoGasto } from "./gastos-form";

export const metadata = { title: "Gastos" };

export default function Page({ searchParams }: PageProps<"/gastos">) {
  return (
    <>
      <h2 className="my-2 text-xl font-bold">Gastos</h2>
      <Suspense fallback={<Cargando />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/gastos">["searchParams"] }) {
  const f = await fechaElegida(searchParams);
  const lunes = lunesDe(f);
  const domingo = sumarDias(lunes, 6);
  const [gastos, semana] = await Promise.all([getGastos(f), getSemanales(lunes, domingo)]);
  const t = totalesGastos(gastos);
  const totalSemana = semana.reduce((s, x) => s + x.monto, 0);
  return (
    <>
      <SelectorFecha fecha={f} />
      <NuevoGasto fecha={f} />
      <div className="card">
        <div className="kv">
          <span>Gastos diarios</span>
          <b>{fmt(t.gD)}</b>
        </div>
        <div className="kv">
          <span>Gastos semanales</span>
          <b>{fmt(t.gS)}</b>
        </div>
        <div className="kv">
          <span>Total del día</span>
          <b>{fmt(t.total)}</b>
        </div>
      </div>
      {!gastos.length && <p className="empty">Sin gastos en esta fecha.</p>}
      {gastos.map((x) => (
        <div key={x.id} className="card">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span>
              {x.descripcion} <span className="pill">{x.tipo}</span>
            </span>
            <b>{fmt(x.monto)}</b>
          </div>
          <EliminarGasto id={x.id} />
        </div>
      ))}
      <h3 className="mt-3.5 mb-1.5 font-bold">
        Gastos semanales de la semana ({lunes} a {domingo})
      </h3>
      <div className="card">
        {semana.length ? (
          <>
            {semana.map((x) => (
              <div key={x.id} className="kv">
                <span>
                  {x.fecha.slice(5)} · {x.descripcion}
                </span>
                <b>{fmt(x.monto)}</b>
              </div>
            ))}
            <div className="kv">
              <span>Total semana</span>
              <b>{fmt(totalSemana)}</b>
            </div>
          </>
        ) : (
          <small className="text-mut">Ninguno esta semana.</small>
        )}
      </div>
    </>
  );
}
