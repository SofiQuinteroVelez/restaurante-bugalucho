"use client";
import { useActionState } from "react";
import { entrar } from "./actions";

export function LoginForm() {
  const [error, accion, pendiente] = useActionState(entrar, null);
  return (
    <form action={accion} className="card">
      <label htmlFor="pin" className="lbl mt-0">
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
        className="inp big-in text-center tracking-widest"
      />
      {error && <p className="mt-2 text-sm font-semibold text-red">{error}</p>}
      <button type="submit" disabled={pendiente} className="btn primary big mt-4 w-full">
        {pendiente ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
