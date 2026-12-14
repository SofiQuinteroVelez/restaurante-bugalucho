"use client";
import { useCallback, useState } from "react";
import type { Resultado } from "@/lib/tipos";
import { useToast } from "./toast";

/** Ejecuta una Server Action, muestra el error (o un mensaje de éxito) y expone si está en curso. */
export function useAccion() {
  const toast = useToast();
  const [pendiente, setPendiente] = useState(false);
  const run = useCallback(
    async <T,>(fn: () => Promise<Resultado<T>>, msgOk?: string): Promise<Resultado<T>> => {
      setPendiente(true);
      try {
        const r = await fn();
        if (!r.ok) toast(r.error, "error");
        else if (msgOk) toast(msgOk, "ok");
        return r;
      } catch {
        toast("Sin conexión. Intenta de nuevo.", "error");
        return { ok: false, error: "red" };
      } finally {
        setPendiente(false);
      }
    },
    [toast],
  );
  return { pendiente, run };
}
