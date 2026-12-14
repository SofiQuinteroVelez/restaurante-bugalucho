// Firma y verificación del token de sesión. Sin dependencias de Next para usarlo en proxy.ts.
import { jwtVerify, SignJWT } from "jose";

export const COOKIE_SESION = "sesion";
export const DURACION_SESION_SEG = 60 * 60 * 24 * 30; // 30 días

function clave(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET falta o tiene menos de 32 caracteres");
  return new TextEncoder().encode(s);
}

export async function firmarToken(): Promise<string> {
  return new SignJWT({ ok: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DURACION_SESION_SEG}s`)
    .sign(clave());
}

export async function tokenValido(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, clave(), { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}
