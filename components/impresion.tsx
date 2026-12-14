"use client";
import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const Ctx = createContext<(ticket: ReactNode) => void>(() => {});

/** Pone el ticket en #ticket (hijo directo de <body>) y abre el diálogo de impresión. */
export function ImpresionProvider({ children }: { children: ReactNode }) {
  const [ticket, setTicket] = useState<{ contenido: ReactNode; n: number } | null>(null);
  useEffect(() => {
    if (!ticket) return;
    const t = setTimeout(() => window.print(), 60);
    return () => clearTimeout(t);
  }, [ticket]);
  return (
    <Ctx value={(contenido) => setTicket((x) => ({ contenido, n: (x?.n ?? 0) + 1 }))}>
      {children}
      {ticket && createPortal(<div id="ticket">{ticket.contenido}</div>, document.body)}
    </Ctx>
  );
}

export function useImprimir() {
  return use(Ctx);
}
