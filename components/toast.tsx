"use client";
import { createContext, use, useCallback, useRef, useState, type ReactNode } from "react";

const Ctx = createContext<(msg: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mostrar = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  return (
    <Ctx value={mostrar}>
      {children}
      {msg && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-ink px-4 py-2.5 text-sm text-white print:hidden"
        >
          {msg}
        </div>
      )}
    </Ctx>
  );
}

export function useToast() {
  return use(Ctx);
}
