"use client";
import { LoaderCircle, LockKeyhole, LogIn } from "lucide-react";
import { useActionState } from "react";
import { ErrorCampo, ICONO } from "@/components/ui";
import { entrar } from "./actions";

export function LoginForm() {
  const [error, accion, pendiente] = useActionState(entrar, null);
  return (
    <form action={accion}>
      <label htmlFor="pin" className="lbl mt-0 flex items-center gap-1.5">
        <LockKeyhole size={16} className="text-mut" aria-hidden />
        PIN
      </label>
      <input
        id="pin"
        name="pin"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        autoFocus
        required
        aria-invalid={!!error}
        aria-describedby={error ? "pin-error" : undefined}
        className="inp big-in text-center tracking-[0.4em]"
      />
      {error && <ErrorCampo id="pin-error">{error}</ErrorCampo>}
      <button type="submit" disabled={pendiente} className="btn btn-pri btn-lg mt-5 w-full">
        {pendiente ? (
          <LoaderCircle size={ICONO} className="animate-spin" aria-hidden />
        ) : (
          <LogIn size={ICONO} aria-hidden />
        )}
        {pendiente ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
