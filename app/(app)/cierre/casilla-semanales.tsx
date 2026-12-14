"use client";
import { useOptimistic, useTransition } from "react";
import { useToast } from "@/components/toast";
import { guardarSemanalesEnCierre } from "./actions";

export function CasillaSemanales({ valor }: { valor: boolean }) {
  const toast = useToast();
  const [optimo, setOptimo] = useOptimistic(valor);
  const [pendiente, start] = useTransition();
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-2.5 py-1 text-sm text-ink2">
      <input
        type="checkbox"
        className="h-5 w-5 accent-pri"
        checked={optimo}
        disabled={pendiente}
        onChange={(e) => {
          const v = e.target.checked;
          start(async () => {
            setOptimo(v);
            const r = await guardarSemanalesEnCierre(v);
            if (!r.ok) toast(r.error, "error");
          });
        }}
      />
      Descontar también los gastos semanales de este día
    </label>
  );
}
