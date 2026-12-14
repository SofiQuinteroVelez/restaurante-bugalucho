import { CalendarRange, Receipt, Wallet } from "lucide-react";
import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { SelectorFecha } from "@/components/selector-fecha";
import { Cifra, EstadoVacio, Etiqueta, TituloPagina, TituloSeccion } from "@/components/ui";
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
      <TituloPagina icono={Wallet}>Gastos</TituloPagina>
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
      <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
        <Cifra etiqueta="Gastos diarios" valor={fmt(t.gD)} />
        <Cifra etiqueta="Gastos semanales" valor={fmt(t.gS)} />
        <Cifra etiqueta="Total del día" valor={fmt(t.total)} icono={Wallet} tono="pri" />
      </div>
      {!gastos.length ? (
        <EstadoVacio icono={Receipt} titulo="Sin gastos en esta fecha" />
      ) : (
        <ul className="card divide-y divide-line py-1">
          {gastos.map((x) => (
            <li key={x.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="font-medium break-words">{x.descripcion}</div>
                <Etiqueta tono={x.tipo === "semanal" ? "pri" : "neutro"}>{x.tipo === "semanal" ? "Semanal" : "Diario"}</Etiqueta>
              </div>
              <b className="text-lg">{fmt(x.monto)}</b>
              <EliminarGasto id={x.id} descripcion={x.descripcion} />
            </li>
          ))}
        </ul>
      )}
      <TituloSeccion icono={CalendarRange} className="mt-6">
        Gastos semanales de la semana ({lunes} a {domingo})
      </TituloSeccion>
      <div className="card py-1">
        {semana.length ? (
          <>
            {semana.map((x) => (
              <div key={x.id} className="kv">
                <span className="min-w-0 break-words">
                  <span className="text-mut">{x.fecha.slice(5)}</span> · {x.descripcion}
                </span>
                <b>{fmt(x.monto)}</b>
              </div>
            ))}
            <div className="kv text-lg">
              <span className="font-semibold">Total semana</span>
              <b>{fmt(totalSemana)}</b>
            </div>
          </>
        ) : (
          <p className="py-3 text-sm text-mut">Ninguno esta semana.</p>
        )}
      </div>
    </>
  );
}
