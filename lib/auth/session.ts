import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESION, DURACION_SESION_SEG, firmarToken, tokenValido } from "./token";

export async function haySesion(): Promise<boolean> {
  const c = await cookies();
  return tokenValido(c.get(COOKIE_SESION)?.value);
}

/** Usar al inicio de cada lectura de datos y de cada Server Action. */
export async function requireSession(): Promise<void> {
  if (!(await haySesion())) redirect("/login");
}

export async function iniciarSesion(): Promise<void> {
  const c = await cookies();
  c.set(COOKIE_SESION, await firmarToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SESION_SEG,
  });
}
