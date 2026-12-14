"use client";
import { useOptimistic, useTransition } from "react";
import { useToast } from "@/components/toast";
import { guardarSemanalesEnCierre } from "./actions";

export function CasillaSemanales({ valor }: { valor: boolean }) {
  const toast = useToast();
  const [optimo, setOptimo] = useOptimistic(valor);
  const [pendiente, start] = useTransition();
  return (
    <label className="my-2 flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        className="h-5 w-5"
        checked={optimo}
        disabled={pendiente}
        onChange={(e) => {
          const v = e.target.checked;
          start(async () => {
            setOptimo(v);
            const r = await guardarSemanalesEnCierre(v);
            if (!r.ok) toast(r.error);
          });
        }}
      />
      Descontar también los gastos semanales de este día
    </label>
  );
}
