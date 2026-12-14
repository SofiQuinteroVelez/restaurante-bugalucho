"use client";
import { Beef, ChefHat, Copy, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { CampoEntero } from "@/components/campos";
import { useConfirmar } from "@/components/confirmar";
import { BarraProgreso, Boton, Campo, EstadoVacio, ICONO } from "@/components/ui";
import { useAccion } from "@/components/use-accion";
import { leerPesos } from "@/lib/negocio/dinero";
import { colorQuedan, textoVendidas, type StockCarne } from "@/lib/negocio/stock";
import { agregarCarne, copiarCarnesUltimoDia, editarInicial, quitarCarne } from "./actions";

const NIVEL = {
  grn: { numero: "text-ok", texto: "Disponible", borde: "border-l-ok" },
  amb: { numero: "text-amb", texto: "Quedan pocas", borde: "border-l-acento" },
  red: { numero: "text-red", texto: "Agotada", borde: "border-l-red" },
} as const;

export function CocinaPanel({ stock, hayAnterior }: { stock: StockCarne[]; hayAnterior: boolean }) {
  const { run, pendiente } = useAccion();
  const confirmar = useConfirmar();
  const quitar = async (c: StockCarne) => {
    if (
      c.vendidas > 0 &&
      !(await confirmar({
        titulo: `¿Quitar ${c.nombre}?`,
        mensaje: "Esta carne ya tiene platos vendidos. ¿Quitarla igual?",
        confirmar: "Quitar carne",
        peligro: true,
        icono: Trash2,
      }))
    )
      return;
    run(() => quitarCarne(c.id));
  };
  return (
    <>
      {!stock.length && (
        <EstadoVacio icono={ChefHat} titulo="Aún no hay carnes para hoy">
          Escribe al inicio del día cuántas porciones hay de cada carne.
          {hayAnterior && (
            <div className="mt-4">
              <Boton icono={Copy} disabled={pendiente} onClick={() => run(copiarCarnesUltimoDia)}>
                Traer los nombres de las carnes del último día
              </Boton>
            </div>
          )}
        </EstadoVacio>
      )}
      <div className="grid gap-x-4 md:grid-cols-2">
        {stock.map((c) => {
          const nivel = colorQuedan(c.quedan);
          const n = NIVEL[nivel];
          return (
            <article key={c.id} className={`card border-l-4 ${n.borde}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg leading-snug font-bold">{c.nombre}</h2>
                  <p className="mt-0.5 text-sm text-mut">
                    Inicial {c.inicial} · {textoVendidas(c)}
                  </p>
                </div>
                <div className="text-right">
                  <div className={`text-6xl leading-none font-extrabold tracking-tight ${n.numero}`}>{c.quedan}</div>
                  <div className={`mt-1 text-xs font-semibold uppercase ${n.numero}`}>
                    {c.quedan > 0 ? "quedan" : n.texto}
                  </div>
                </div>
              </div>
              <div className="mt-3">
                <BarraProgreso
                  valor={c.inicial > 0 ? c.quedan / c.inicial : 0}
                  tono={nivel}
                  etiqueta={`${c.nombre}: quedan ${c.quedan} de ${c.inicial}`}
                />
              </div>
              <div className="mt-3 flex items-end gap-2">
                <Campo etiqueta="Cantidad inicial" htmlFor={`inicial-${c.id}`} className="flex-1 [&_.lbl]:mt-0">
                  <CampoEntero
                    id={`inicial-${c.id}`}
                    valor={c.inicial}
                    onGuardar={(v) => run(() => editarInicial({ id: c.id, inicial: v }))}
                  />
                </Campo>
                <Boton
                  variante="pel"
                  icono={Trash2}
                  soloIcono
                  className="!min-h-12 !w-12"
                  aria-label={`Quitar ${c.nombre}`}
                  title="Quitar"
                  disabled={pendiente}
                  onClick={() => quitar(c)}
                />
              </div>
            </article>
          );
        })}
      </div>
      <NuevaCarne />
    </>
  );
}

function NuevaCarne() {
  const { run, pendiente } = useAccion();
  const [nombre, setNombre] = useState("");
  const [cant, setCant] = useState("");
  const [errores, setErrores] = useState<{ nombre?: string; cant?: string }>({});
  const agregar = async () => {
    const n = leerPesos(cant);
    const e = {
      nombre: nombre.trim() ? undefined : "Escribe el nombre de la carne",
      cant: n === null ? "Escribe la cantidad" : undefined,
    };
    setErrores(e);
    if (e.nombre || e.cant || n === null) return;
    const r = await run(() => agregarCarne({ nombre: nombre.trim(), inicial: n }));
    if (r.ok) {
      setNombre("");
      setCant("");
    }
  };
  const alEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      agregar();
    }
  };
  return (
    <section className="card">
      <h2 className="flex items-center gap-2 font-semibold">
        <Beef size={ICONO} className="text-pri" aria-hidden />
        Agregar carne
      </h2>
      <div className="grid gap-x-3 sm:grid-cols-[1fr_140px]">
        <Campo etiqueta="Nombre" htmlFor="carne-nombre" error={errores.nombre}>
          <input
            id="carne-nombre"
            className="inp"
            placeholder="Ej: Pechuga a la plancha"
            value={nombre}
            aria-invalid={!!errores.nombre}
            aria-describedby={errores.nombre ? "carne-nombre-error" : undefined}
            onChange={(e) => {
              setNombre(e.target.value);
              setErrores((x) => ({ ...x, nombre: undefined }));
            }}
            onKeyDown={alEnter}
          />
        </Campo>
        <Campo etiqueta="Porciones" htmlFor="carne-cant" error={errores.cant}>
          <input
            id="carne-cant"
            className="inp"
            inputMode="numeric"
            placeholder="Ej: 20"
            value={cant}
            aria-invalid={!!errores.cant}
            aria-describedby={errores.cant ? "carne-cant-error" : undefined}
            onChange={(e) => {
              setCant(e.target.value);
              setErrores((x) => ({ ...x, cant: undefined }));
            }}
            onKeyDown={alEnter}
          />
        </Campo>
      </div>
      <Boton variante="pri" icono={Plus} className="mt-4 w-full sm:w-auto" disabled={pendiente} onClick={agregar}>
        Agregar
      </Boton>
    </section>
  );
}
