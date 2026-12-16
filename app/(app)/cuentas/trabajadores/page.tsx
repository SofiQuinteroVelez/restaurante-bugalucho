import { HardHat, Users, Utensils } from "lucide-react";
import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { Cifra, EstadoVacio, TituloPagina, TituloSeccion } from "@/components/ui";
import { getAlmuerzosRango, type AlmuerzoCuenta } from "@/lib/datos/cuentas";
import { rangoElegido } from "@/lib/datos/hoy";
import { inicioDeMes, resumenAlmuerzos } from "@/lib/negocio/cuentas";
import { fmt } from "@/lib/negocio/dinero";
import { lunesDe } from "@/lib/negocio/fechas";
import { FiltroRango } from "../filtro-rango";
import { SubNavCuentas } from "../sub-nav";

export const metadata = { title: "Control de trabajadores" };

export default function Page({ searchParams }: PageProps<"/cuentas/trabajadores">) {
  return (
    <>
      <TituloPagina icono={Users}>Cuentas</TituloPagina>
      <SubNavCuentas />
      <Suspense fallback={<Cargando />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const activos = (xs: AlmuerzoCuenta[]) => xs.filter((x) => x.estado === "activo");
const contar = (xs: AlmuerzoCuenta[]) => xs.reduce((s, x) => s + x.cantidad, 0);

async function Contenido({ searchParams }: { searchParams: PageProps<"/cuentas/trabajadores">["searchParams"] }) {
  const { hoy, desde, hasta } = await rangoElegido(searchParams);
  const lunes = lunesDe(hoy);
  const mes = inicioDeMes(hoy);
  const base = lunes < mes ? lunes : mes;
  const [periodo, rango] = await Promise.all([
    getAlmuerzosRango(base, hoy, { tipo: "trabajador" }).then(activos),
    getAlmuerzosRango(desde, hasta, { tipo: "trabajador" }).then(activos),
  ]);

  // Por trabajador: hoy, semana y mes.
  const filas = new Map<string, { nombre: string; hoy: number; semana: number; mes: number; rango: number }>();
  const fila = (a: AlmuerzoCuenta) => {
    let f = filas.get(a.personaId);
    if (!f) filas.set(a.personaId, (f = { nombre: a.personaNombre, hoy: 0, semana: 0, mes: 0, rango: 0 }));
    return f;
  };
  for (const a of periodo) {
    const f = fila(a);
    if (a.fecha === hoy) f.hoy += a.cantidad;
    if (a.fecha >= lunes) f.semana += a.cantidad;
    if (a.fecha >= mes) f.mes += a.cantidad;
  }
  for (const a of rango) fila(a).rango += a.cantidad;
  const lista = [...filas.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const costo = resumenAlmuerzos(rango).trabajador.valor;

  return (
    <>
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Cifra etiqueta="Hoy" valor={contar(periodo.filter((a) => a.fecha === hoy))} />
        <Cifra etiqueta="Semana" valor={contar(periodo.filter((a) => a.fecha >= lunes))} />
        <Cifra etiqueta="Mes" valor={contar(periodo.filter((a) => a.fecha >= mes))} />
      </div>

      <TituloSeccion icono={HardHat}>Por trabajador</TituloSeccion>
      {!lista.length ? (
        <EstadoVacio icono={HardHat} titulo="Sin almuerzos de trabajadores" />
      ) : (
        <div className="card mb-5 overflow-x-auto py-1">
          <table className="w-full text-left">
            <thead className="text-sm text-mut">
              <tr className="border-b border-line">
                <th className="py-2 font-medium">Trabajador</th>
                <th className="py-2 text-right font-medium">Hoy</th>
                <th className="py-2 text-right font-medium">Semana</th>
                <th className="py-2 text-right font-medium">Mes</th>
                <th className="py-2 text-right font-medium">Rango</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((f) => (
                <tr key={f.nombre} className="border-b border-line last:border-0">
                  <td className="py-2 pr-2 font-medium">{f.nombre}</td>
                  <td className="py-2 text-right">{f.hoy}</td>
                  <td className="py-2 text-right">{f.semana}</td>
                  <td className="py-2 text-right">{f.mes}</td>
                  <td className="py-2 text-right font-semibold">{f.rango}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TituloSeccion icono={Utensils}>Consumos del rango</TituloSeccion>
      <FiltroRango desde={desde} hasta={hasta} />
      <div className="mb-3 grid grid-cols-2 gap-3">
        <Cifra etiqueta="Almuerzos en el rango" valor={contar(rango)} />
        <Cifra etiqueta="Costo de almuerzos regalados" valor={fmt(costo)} />
      </div>
      <p className="mb-3 text-sm text-mut">El costo es informativo (cantidad × precio del almuerzo); no es gasto ni ingreso.</p>
      {!rango.length ? (
        <EstadoVacio icono={Utensils} titulo="Sin consumos en estas fechas" />
      ) : (
        <ul className="card divide-y divide-line py-1">
          {rango.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="block font-medium">{a.personaNombre}</span>
                <span className="text-sm text-ink2">
                  {a.cantidad > 1 ? `${a.cantidad} × ` : ""}
                  {a.carneNombre ?? "Sin carne"}
                </span>
              </span>
              <span className="shrink-0 text-right text-sm text-mut">
                {a.fecha}
                <br />
                {a.hora}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
