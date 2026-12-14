"use client";
import { useState } from "react";
import { CampoEntero } from "@/components/campos";
import { useToast } from "@/components/toast";
import { useAccion } from "@/components/use-accion";
import { leerPesos } from "@/lib/negocio/dinero";
import { colorQuedan, textoVendidas, type StockCarne } from "@/lib/negocio/stock";
import { agregarCarne, copiarCarnesUltimoDia, editarInicial, quitarCarne } from "./actions";

const COLOR = { grn: "text-ok", amb: "text-amb", red: "text-red" } as const;

export function CocinaPanel({ stock, hayAnterior }: { stock: StockCarne[]; hayAnterior: boolean }) {
  const { run, pendiente } = useAccion();
  return (
    <>
      {!stock.length && (
        <>
          <div className="warn">Escribe al inicio del día cuántas porciones hay de cada carne.</div>
          {hayAnterior && (
            <button className="btn mb-2.5" disabled={pendiente} onClick={() => run(copiarCarnesUltimoDia)}>
              Traer los nombres de las carnes del último día
            </button>
          )}
        </>
      )}
      {stock.map((c) => (
        <div key={c.id} className="card">
          <div className="grid grid-cols-[1fr_auto] items-center gap-2">
            <div>
              <b className="text-lg">{c.nombre}</b>
              <br />
              <small className="text-mut">
                Inicial {c.inicial} · {textoVendidas(c)}
              </small>
            </div>
            <div className={`min-w-[70px] text-center text-[44px] font-extrabold ${COLOR[colorQuedan(c.quedan)]}`}>
              {c.quedan}
            </div>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <label className="text-[13px] whitespace-nowrap text-mut">Cantidad inicial</label>
            <CampoEntero valor={c.inicial} onGuardar={(n) => run(() => editarInicial({ id: c.id, inicial: n }))} />
            <button
              className="btn danger sm"
              disabled={pendiente}
              onClick={() => {
                if (c.vendidas > 0 && !confirm("Esta carne ya tiene platos vendidos. ¿Quitarla igual?")) return;
                run(() => quitarCarne(c.id));
              }}
            >
              Quitar
            </button>
          </div>
        </div>
      ))}
      <NuevaCarne />
    </>
  );
}

function NuevaCarne() {
  const { run, pendiente } = useAccion();
  const toast = useToast();
  const [nombre, setNombre] = useState("");
  const [cant, setCant] = useState("");
  const agregar = async () => {
    if (!nombre.trim()) return toast("Escribe el nombre de la carne");
    const n = leerPesos(cant);
    if (n === null) return toast("Escribe la cantidad");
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
    <div className="card">
      <h3 className="font-bold">Agregar carne</h3>
      <div className="mt-1.5 flex gap-2">
        <input
          className="inp flex-1"
          placeholder="Ej: Pechuga a la plancha"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          onKeyDown={alEnter}
        />
        <input
          className="inp max-w-[90px]"
          inputMode="numeric"
          placeholder="Cant."
          value={cant}
          onChange={(e) => setCant(e.target.value)}
          onKeyDown={alEnter}
        />
      </div>
      <button className="btn primary mt-2" disabled={pendiente} onClick={agregar}>
        Agregar
      </button>
    </div>
  );
}
