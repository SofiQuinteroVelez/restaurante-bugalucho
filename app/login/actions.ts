"use server";
import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { iniciarSesion } from "@/lib/auth/session";

function igualSeguro(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export async function entrar(_prev: string | null, formData: FormData): Promise<string | null> {
  const pin = String(formData.get("pin") ?? "").trim();
  const esperado = process.env.APP_PIN;
  if (!esperado) return "El PIN no está configurado en el servidor (APP_PIN).";
  if (!pin || !igualSeguro(pin, esperado)) {
    // Pequeña espera para frenar intentos repetidos.
    await new Promise((r) => setTimeout(r, 800));
    return "PIN incorrecto";
  }
  await iniciarSesion();
  redirect("/pedidos");
}
