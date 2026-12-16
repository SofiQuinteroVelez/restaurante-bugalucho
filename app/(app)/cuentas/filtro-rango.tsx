"use client";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Boton } from "@/components/ui";

/** Rango de fechas en la URL (?desde=&hasta=). */
export function FiltroRango({ desde, hasta }: { desde: string; hasta: string }) {
  const router = useRouter();
  const ruta = usePathname();
  const [d, setD] = useState(desde);
  const [h, setH] = useState(hasta);
  const invalido = !d || !h || d > h;
  return (
    <form
      className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        if (!invalido) router.push(`${ruta}?desde=${d}&hasta=${h}`);
      }}
    >
      <div>
        <label className="lbl" htmlFor="rango-desde">
          Desde
        </label>
        <input id="rango-desde" type="date" className="inp" value={d} onChange={(e) => setD(e.target.value)} />
      </div>
      <div>
        <label className="lbl" htmlFor="rango-hasta">
          Hasta
        </label>
        <input id="rango-hasta" type="date" className="inp" value={h} onChange={(e) => setH(e.target.value)} />
      </div>
      <Boton type="submit" variante="pri" className="col-span-2 sm:col-span-1" disabled={invalido}>
        Ver
      </Boton>
    </form>
  );
}
