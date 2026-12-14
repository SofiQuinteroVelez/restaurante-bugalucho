"use client";
import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { ICONO } from "./ui";

/** Diálogo modal: se cierra con Escape, con el botón X o tocando el fondo. */
export function Modal({
  titulo,
  icono: Icono,
  tono = "pri",
  children,
  onCerrar,
}: {
  titulo: ReactNode;
  icono?: LucideIcon;
  tono?: "pri" | "peligro" | "alerta";
  children: ReactNode;
  onCerrar: () => void;
}) {
  const idTitulo = useId();
  const caja = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onCerrar);
  useEffect(() => {
    cerrar.current = onCerrar;
  });

  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    // Enfoca el primer campo, o si no hay, el primer botón de acción.
    const el =
      caja.current?.querySelector<HTMLElement>("input, select, textarea") ??
      caja.current?.querySelector<HTMLElement>("[data-autofocus]");
    el?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && cerrar.current();
    document.addEventListener("keydown", tecla);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = overflow;
      previo?.focus?.();
    };
  }, []);

  const colorIcono = { pri: "bg-pri-suave text-pri", peligro: "bg-red-suave text-red", alerta: "bg-amb-suave text-amb" }[tono];

  return (
    <div
      className="fixed inset-0 z-40 flex animate-aparecer items-end justify-center bg-ink/50 p-3 sm:items-center print:hidden"
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
    >
      <div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className="w-full max-w-md animate-subir rounded-2xl bg-card p-5 shadow-xl"
      >
        <div className="mb-3 flex items-start gap-3">
          {Icono && (
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${colorIcono}`}>
              <Icono size={ICONO} aria-hidden />
            </span>
          )}
          <h2 id={idTitulo} className="flex-1 pt-1.5 text-lg leading-snug font-semibold">
            {titulo}
          </h2>
          <button type="button" className="btn btn-fan btn-icono -mt-1 -mr-2" aria-label="Cerrar" onClick={onCerrar}>
            <X size={ICONO} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
