"use client";
import { CalendarDays } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Boton } from "./ui";

/** Selector de fecha (se guarda en la URL como ?fecha=) con botón "Hoy". */
export function SelectorFecha({ fecha }: { fecha: string }) {
  const router = useRouter();
  const ruta = usePathname();
  return (
    <div className="mb-4 flex items-center gap-2">
      <label htmlFor="fecha" className="sr-only">
        Fecha
      </label>
      <div className="relative flex-1">
        <CalendarDays
          size={20}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mut"
          aria-hidden
        />
        <input
          id="fecha"
          type="date"
          className="inp pl-11"
          value={fecha}
          onChange={(e) => router.push(e.target.value ? `${ruta}?fecha=${e.target.value}` : ruta)}
        />
      </div>
      <Boton onClick={() => router.push(ruta)}>Hoy</Boton>
    </div>
  );
}
