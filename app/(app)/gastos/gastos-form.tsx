"use client";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { useAccion } from "@/components/use-accion";
import { leerPesos } from "@/lib/negocio/dinero";
import { agregarGasto, eliminarGasto } from "./actions";

export function NuevoGasto({ fecha }: { fecha: string }) {
  const { run, pendiente } = useAccion();
  const toast = useToast();
  const [descripcion, setDescripcion] = useState("");
  const [monto, setMonto] = useState("");
  const [tipo, setTipo] = useState<"diario" | "semanal">("diario");

  const agregar = async () => {
    const m = leerPesos(monto);
    if (!descripcion.trim() || !m) return toast("Escribe descripción y monto");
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
    <div className="card">
      <label className="lbl mt-0" htmlFor="gasto-desc">
        Descripción
      </label>
      <input
        id="gasto-desc"
        className="inp"
        placeholder="Ej: Verduras, gas, arriendo…"
        value={descripcion}
        maxLength={200}
        onChange={(e) => setDescripcion(e.target.value)}
        onKeyDown={alEnter}
      />
      <div className="mt-1.5 flex gap-2">
        <input
          className="inp flex-1"
          inputMode="numeric"
          placeholder="Monto"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          onKeyDown={alEnter}
        />
        <select className="inp max-w-[140px]" value={tipo} onChange={(e) => setTipo(e.target.value as "diario" | "semanal")}>
          <option value="diario">Diario</option>
          <option value="semanal">Semanal</option>
        </select>
      </div>
      <button className="btn primary mt-2.5" disabled={pendiente} onClick={agregar}>
        Agregar gasto
      </button>
    </div>
  );
}

export function EliminarGasto({ id }: { id: string }) {
  const { run, pendiente } = useAccion();
  return (
    <button className="btn danger sm" disabled={pendiente} onClick={() => run(() => eliminarGasto(id))}>
      Eliminar
    </button>
  );
}
