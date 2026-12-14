"use client";
import { usePathname, useRouter } from "next/navigation";

/** Selector de fecha (se guarda en la URL como ?fecha=) con botón "Hoy". */
export function SelectorFecha({ fecha }: { fecha: string }) {
  const router = useRouter();
  const ruta = usePathname();
  return (
    <div className="mb-2.5 flex items-center gap-2">
      <input
        type="date"
        className="inp flex-1"
        value={fecha}
        onChange={(e) => router.push(e.target.value ? `${ruta}?fecha=${e.target.value}` : ruta)}
      />
      <button className="btn" onClick={() => router.push(ruta)}>
        Hoy
      </button>
    </div>
  );
}
