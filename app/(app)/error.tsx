"use client";
import { RotateCcw, ServerCrash } from "lucide-react";
import { useEffect } from "react";
import { Boton } from "@/components/ui";

/** Pantalla de error de cualquier sección (por ejemplo, sin conexión con la base de datos). */
export default function ErrorSeccion({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-suave text-red">
        <ServerCrash size={24} aria-hidden />
      </span>
      <h1 className="text-lg font-semibold">No se pudo cargar esta pantalla</h1>
      <p className="mt-1 mb-5 text-sm text-mut">Revisa la conexión a internet e inténtalo de nuevo.</p>
      <Boton variante="pri" icono={RotateCcw} onClick={() => retry()}>
        Reintentar
      </Boton>
    </div>
  );
}
