"use client";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { createContext, use, useCallback, useRef, useState, type ReactNode } from "react";
import { ICONO } from "./ui";

export type TipoAviso = "ok" | "error" | "info";
const Ctx = createContext<(msg: string, tipo?: TipoAviso) => void>(() => {});

const ESTILO = {
  ok: { icono: CircleCheck, color: "text-[#4ade80]" },
  error: { icono: CircleAlert, color: "text-[#f87171]" },
  info: { icono: Info, color: "text-[#93c5fd]" },
} as const;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<{ msg: string; tipo: TipoAviso; n: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mostrar = useCallback((msg: string, tipo: TipoAviso = "info") => {
    setAviso((a) => ({ msg, tipo, n: (a?.n ?? 0) + 1 }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAviso(null), 3000);
  }, []);
  const e = aviso ? ESTILO[aviso.tipo] : null;
  return (
    <Ctx value={mostrar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8 lg:pl-64 print:hidden">
        {aviso && e && (
          <div
            key={aviso.n}
            role={aviso.tipo === "error" ? "alert" : "status"}
            className="flex max-w-md animate-subir items-center gap-2.5 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-lg"
          >
            <e.icono size={ICONO} className={`shrink-0 ${e.color}`} aria-hidden />
            {aviso.msg}
          </div>
        )}
      </div>
    </Ctx>
  );
}

export function useToast() {
  return use(Ctx);
}
