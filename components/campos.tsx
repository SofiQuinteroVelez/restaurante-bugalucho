"use client";
import { useState } from "react";
import { leerPesos } from "@/lib/negocio/dinero";

/** Campo de texto que guarda al salir del campo (o con Enter) si cambió. */
export function CampoTexto({
  id,
  valor,
  onGuardar,
  ...attrs
}: { id?: string; valor: string; onGuardar: (v: string) => void } & Omit<React.ComponentProps<"input">, "value" | "onChange">) {
  const [texto, setTexto] = useState(valor);
  const [base, setBase] = useState(valor);
  if (valor !== base) {
    setBase(valor);
    setTexto(valor);
  }
  const guardar = () => {
    const v = texto.trim();
    if (!v) setTexto(valor);
    else if (v !== valor) onGuardar(v);
  };
  return (
    <input
      {...attrs}
      id={id}
      className="inp"
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={guardar}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
    />
  );
}

/** Campo numérico entero (pesos o cantidades) que guarda al salir del campo (o con Enter) si cambió. */
export function CampoEntero({
  id,
  valor,
  onGuardar,
  ...attrs
}: { id?: string; valor: number; onGuardar: (v: number) => void } & Omit<React.ComponentProps<"input">, "value" | "onChange">) {
  const [texto, setTexto] = useState(String(valor));
  const [base, setBase] = useState(valor);
  if (valor !== base) {
    setBase(valor);
    setTexto(String(valor));
  }
  const guardar = () => {
    const p = leerPesos(texto);
    if (p === null) setTexto(String(valor));
    else if (p !== valor) onGuardar(p);
  };
  return (
    <input
      {...attrs}
      id={id}
      className="inp"
      inputMode="numeric"
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={guardar}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
    />
  );
}
