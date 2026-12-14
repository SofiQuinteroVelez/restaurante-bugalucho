"use client";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Boton, Campo, ICONO } from "@/components/ui";
import { useAccion } from "@/components/use-accion";
import { leerPesos } from "@/lib/negocio/dinero";
import { agregarGasto, eliminarGasto } from "./actions";

type Tipo = "diario" | "semanal";

export function NuevoGasto({ fecha }: { fecha: string }) {
  const { run, pendiente } = useAccion();
  const [descripcion, setDescripcion] = useState("");
  const [monto, setMonto] = useState("");
  const [tipo, setTipo] = useState<Tipo>("diario");
  const [errores, setErrores] = useState<{ descripcion?: string; monto?: string }>({});

  const agregar = async () => {
    const m = leerPesos(monto);
    const e = {
      descripcion: descripcion.trim() ? undefined : "Escribe la descripción",
      monto: m ? undefined : "Escribe el monto",
    };
    setErrores(e);
    if (e.descripcion || e.monto || !m) return;
    const r = await run(() => agregarGasto({ fecha, descripcion: descripcion.trim(), monto: m, tipo }));
    if (r.ok) {
      setDescripcion("");
      setMonto("");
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
        <Plus size={ICONO} className="text-pri" aria-hidden />
        Nuevo gasto
      </h2>
      <Campo etiqueta="Descripción" htmlFor="gasto-desc" error={errores.descripcion}>
        <input
          id="gasto-desc"
          className="inp"
          placeholder="Ej: Verduras, gas, arriendo…"
          value={descripcion}
          maxLength={200}
          aria-invalid={!!errores.descripcion}
          aria-describedby={errores.descripcion ? "gasto-desc-error" : undefined}
          onChange={(e) => {
            setDescripcion(e.target.value);
            setErrores((x) => ({ ...x, descripcion: undefined }));
          }}
          onKeyDown={alEnter}
        />
      </Campo>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Campo etiqueta="Monto" htmlFor="gasto-monto" error={errores.monto}>
          <input
            id="gasto-monto"
            className="inp"
            inputMode="numeric"
            placeholder="Ej: 25.000"
            value={monto}
            aria-invalid={!!errores.monto}
            aria-describedby={errores.monto ? "gasto-monto-error" : undefined}
            onChange={(e) => {
              setMonto(e.target.value);
              setErrores((x) => ({ ...x, monto: undefined }));
            }}
            onKeyDown={alEnter}
          />
        </Campo>
        <div>
          <span className="lbl" id="gasto-tipo">
            Tipo
          </span>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="gasto-tipo">
            {(["diario", "semanal"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tipo === t}
                className={`min-h-12 rounded-xl border-2 font-semibold transition-colors duration-150 ${
                  tipo === t ? "border-pri bg-pri-suave text-pri-hover" : "border-line bg-card text-ink2 hover:border-borde"
                }`}
                onClick={() => setTipo(t)}
              >
                {t === "diario" ? "Diario" : "Semanal"}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Boton variante="pri" icono={Plus} className="mt-4 w-full sm:w-auto" disabled={pendiente} onClick={agregar}>
        Agregar gasto
      </Boton>
    </section>
  );
}

export function EliminarGasto({ id, descripcion }: { id: string; descripcion: string }) {
  const { run, pendiente } = useAccion();
  return (
    <Boton
      variante="pel"
      icono={Trash2}
      soloIcono
      aria-label={`Eliminar gasto ${descripcion}`}
      title="Eliminar"
      disabled={pendiente}
      onClick={() => run(() => eliminarGasto(id))}
    />
  );
}
