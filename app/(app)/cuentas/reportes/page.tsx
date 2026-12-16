import { ChartColumn, HandCoins, Ticket, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Cargando } from "@/components/cargando";
import { Cifra, EstadoVacio, TituloPagina, TituloSeccion } from "@/components/ui";
import { getAlmuerzosRango, getReportes } from "@/lib/datos/cuentas";
import { rangoElegido } from "@/lib/datos/hoy";
import { NOMBRE_TIPO, type TipoPersona } from "@/lib/negocio/cuentas";
import { fmt } from "@/lib/negocio/dinero";
import { FiltroRango } from "../filtro-rango";
import { SubNavCuentas } from "../sub-nav";

export const metadata = { title: "Reportes de cuentas" };

export default function Page({ searchParams }: PageProps<"/cuentas/reportes">) {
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

async function Contenido({ searchParams }: { searchParams: PageProps<"/cuentas/reportes">["searchParams"] }) {
  const { hoy, desde, hasta } = await rangoElegido(searchParams);
  const [r, almuerzos] = await Promise.all([getReportes(hoy), getAlmuerzosRango(desde, hasta)]);

  // Consumo por persona en el rango (almuerzos activos; el tipo es el que tenía al registrarse).
  const porPersona = new Map<string, { id: string; nombre: string; tipos: Partial<Record<TipoPersona, number>>; total: number; fiado: number }>();
  for (const a of almuerzos) {
    if (a.estado !== "activo") continue;
    let f = porPersona.get(a.personaId);
    if (!f) porPersona.set(a.personaId, (f = { id: a.personaId, nombre: a.personaNombre, tipos: {}, total: 0, fiado: 0 }));
    f.tipos[a.tipo] = (f.tipos[a.tipo] ?? 0) + a.cantidad;
    f.total += a.cantidad;
    if (a.tipo === "fiado") f.fiado += a.precio * a.cantidad;
  }
  const consumo = [...porPersona.values()].sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, "es"));

  return (
    <>
      <TituloSeccion icono={HandCoins}>Quién debe</TituloSeccion>
      <div className="mb-3">
        <Cifra etiqueta="Total que deben" valor={fmt(r.deudaTotal)} tono={r.deudaTotal > 0 ? "peligro" : "neutro"} />
      </div>
      {!r.deudas.length ? (
        <EstadoVacio icono={HandCoins} titulo="Nadie debe" />
      ) : (
        <ol className="card mb-5 divide-y divide-line py-1">
          {r.deudas.map((d, i) => (
            <li key={d.persona.id}>
              <Link href={`/cuentas/${d.persona.id}`} className="flex min-h-12 items-center justify-between gap-3 py-2 hover:text-pri">
                <span>
                  <span className="mr-2 text-mut">{i + 1}.</span>
                  {d.persona.nombre}
                </span>
                <b className="text-red">{fmt(d.deuda)}</b>
              </Link>
            </li>
          ))}
        </ol>
      )}

      <TituloSeccion icono={Ticket} className="mt-6">
        Tiqueteras activas
      </TituloSeccion>
      {!r.tiqueteras.length ? (
        <EstadoVacio icono={Ticket} titulo="No hay tiqueteras con almuerzos por usar" />
      ) : (
        <ul className="card mb-5 divide-y divide-line py-1">
          {r.tiqueteras.map((t) => (
            <li key={t.persona.id}>
              <Link href={`/cuentas/${t.persona.id}`} className="flex min-h-12 items-center justify-between gap-3 py-2 hover:text-pri">
                <span>
                  {t.persona.nombre}
                  {t.tiqueteras > 1 && <span className="text-sm text-mut"> · {t.tiqueteras} tiqueteras</span>}
                </span>
                <span>
                  Quedan <b>{t.restantes}</b>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <TituloSeccion icono={ChartColumn} className="mt-6">
        Consumo por persona
      </TituloSeccion>
      <FiltroRango desde={desde} hasta={hasta} />
      {!consumo.length ? (
        <EstadoVacio icono={ChartColumn} titulo="Sin almuerzos de cuentas en estas fechas" />
      ) : (
        <ul className="card divide-y divide-line py-1">
          {consumo.map((c) => (
            <li key={c.id}>
              <Link href={`/cuentas/${c.id}`} className="flex min-h-12 items-center justify-between gap-3 py-2 hover:text-pri">
                <span className="min-w-0">
                  <span className="block font-medium">{c.nombre}</span>
                  <span className="text-sm text-ink2">
                    {(Object.entries(c.tipos) as [TipoPersona, number][])
                      .map(([t, n]) => `${NOMBRE_TIPO[t]}: ${n}`)
                      .join(" · ")}
                    {c.fiado > 0 && ` · Fiado ${fmt(c.fiado)}`}
                  </span>
                </span>
                <b className="shrink-0">{c.total}</b>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
