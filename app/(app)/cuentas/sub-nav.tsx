"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const SECCIONES = [
  { href: "/cuentas", nombre: "Personas" },
  { href: "/cuentas/trabajadores", nombre: "Trabajadores" },
  { href: "/cuentas/reportes", nombre: "Reportes" },
];

/** Pestañas internas de Cuentas. */
export function SubNavCuentas() {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones de cuentas" className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-suave p-1">
      {SECCIONES.map((s) => {
        const on = ruta === s.href;
        return (
          <Link
            key={s.href}
            href={s.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-lg text-sm font-semibold transition-colors duration-150 ${
              on ? "bg-card text-pri-hover shadow-card" : "text-ink2 hover:text-ink"
            }`}
          >
            {s.nombre}
          </Link>
        );
      })}
    </nav>
  );
}
