"use client";
import type { LucideIcon } from "lucide-react";
import { TriangleAlert } from "lucide-react";
import { createContext, use, useCallback, useRef, useState, type ReactNode } from "react";
import { Modal } from "./modal";
import { Boton } from "./ui";

export type OpcionesConfirmar = {
  titulo: string;
  mensaje?: ReactNode;
  confirmar: string; // texto del botón que confirma
  cancelar?: string;
  peligro?: boolean; // botón rojo (anular, quitar)
  icono?: LucideIcon;
};

const Ctx = createContext<(o: OpcionesConfirmar) => Promise<boolean>>(async () => false);

/** Reemplaza a confirm() del navegador por un diálogo propio. */
export function ConfirmarProvider({ children }: { children: ReactNode }) {
  const [abierto, setAbierto] = useState<OpcionesConfirmar | null>(null);
  const resolver = useRef<(v: boolean) => void>(undefined);
  const preguntar = useCallback(
    (o: OpcionesConfirmar) =>
      new Promise<boolean>((res) => {
        resolver.current?.(false);
        resolver.current = res;
        setAbierto(o);
      }),
    [],
  );
  const responder = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = undefined;
    setAbierto(null);
  };
  return (
    <Ctx value={preguntar}>
      {children}
      {abierto && (
        <Modal
          titulo={abierto.titulo}
          icono={abierto.icono ?? TriangleAlert}
          tono={abierto.peligro ? "peligro" : "alerta"}
          onCerrar={() => responder(false)}
        >
          {abierto.mensaje && <div className="mb-5 text-ink2">{abierto.mensaje}</div>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Boton onClick={() => responder(false)}>{abierto.cancelar ?? "Cancelar"}</Boton>
            <Boton
              variante={abierto.peligro ? "pel" : "pri"}
              className={abierto.peligro ? "!border-red !bg-red !text-white hover:!bg-[#991b1b]" : ""}
              data-autofocus
              onClick={() => responder(true)}
            >
              {abierto.confirmar}
            </Boton>
          </div>
        </Modal>
      )}
    </Ctx>
  );
}

export function useConfirmar() {
  return use(Ctx);
}
