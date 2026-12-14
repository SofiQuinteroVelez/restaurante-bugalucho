import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, tokenValido } from "@/lib/auth/token";

// Revisión rápida: sin sesión válida todo redirige a /login.
// Cada página y Server Action vuelve a verificar la sesión en el servidor (requireSession).
export async function proxy(request: NextRequest) {
  const ok = await tokenValido(request.cookies.get(COOKIE_SESION)?.value);
  const enLogin = request.nextUrl.pathname === "/login";
  if (!ok && !enLogin) return NextResponse.redirect(new URL("/login", request.url));
  if (ok && enLogin) return NextResponse.redirect(new URL("/pedidos", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
