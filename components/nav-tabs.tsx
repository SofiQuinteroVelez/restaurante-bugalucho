"use client";
import type { LucideIcon } from "lucide-react";
import { BookOpen, Calculator, ChefHat, CircleCheck, ClipboardList, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";

const TABS: { href: string; icono: LucideIcon; nombre: string }[] = [
  { href: "/pedidos", icono: ClipboardList, nombre: "Pedidos" },
  { href: "/pagados", icono: CircleCheck, nombre: "Pagados" },
  { href: "/cocina", icono: ChefHat, nombre: "Cocina" },
  { href: "/cuentas", icono: Users, nombre: "Cuentas" },
  { href: "/menu", icono: BookOpen, nombre: "Menú" },
  { href: "/gastos", icono: Wallet, nombre: "Gastos" },
  { href: "/cierre", icono: Calculator, nombre: "Cierre" },
];

function Insignia({ n, className }: { n: number; className: string }) {
  return (
    <span
      className={`min-w-5 rounded-full bg-red px-1.5 text-center text-xs leading-5 font-bold text-white ${className}`}
      aria-label={`${n} en mesa`}
    >
      {n}
    </span>
  );
}

/**
 * Navegación: barra inferior en celular y barra lateral desde 1024 px.
 * Sin `ruta` (mientras carga) no marca ninguna pestaña.
 */
function Navegacion({ ruta, enMesa }: { ruta?: string; enMesa?: number }) {
  // Mientras se arma un pedido la barra inferior se oculta (deja sitio al total), como en el prototipo.
  const armando = !!ruta && (ruta === "/pedidos/nuevo" || ruta.endsWith("/editar"));
  const activa = (href: string) => !!ruta && (ruta === href || ruta.startsWith(href + "/"));
  return (
    <>
      <nav
        aria-label="Secciones"
        className={`fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden ${
          armando ? "hidden" : "flex"
        }`}
      >
        {TABS.map((t) => {
          const on = activa(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`relative flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 ${
                on ? "text-pri" : "text-mut hover:text-ink"
              }`}
            >
              {on && <span className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-pri" aria-hidden />}
              <span className={`flex h-8 w-11 items-center justify-center rounded-full ${on ? "bg-pri-suave" : ""}`}>
                <t.icono size={24} strokeWidth={on ? 2.25 : 2} aria-hidden />
              </span>
              {t.nombre}
              {t.href === "/pedidos" && !!enMesa && <Insignia n={enMesa} className="absolute top-1 left-1/2 ml-2" />}
            </Link>
          );
        })}
      </nav>

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-line bg-card px-4 py-5 lg:flex print:hidden">
        <Link href="/pedidos" className="mb-6 block px-2" aria-label="Ir a pedidos">
          <Logo className="h-auto w-40" priority />
        </Link>
        <nav aria-label="Secciones" className="flex flex-col gap-1">
          {TABS.map((t) => {
            const on = activa(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium transition-colors duration-150 ${
                  on ? "bg-pri-suave font-semibold text-pri-hover" : "text-ink2 hover:bg-suave hover:text-ink"
                }`}
              >
                <t.icono size={24} strokeWidth={on ? 2.25 : 2} aria-hidden />
                <span className="flex-1">{t.nombre}</span>
                {t.href === "/pedidos" && !!enMesa && <Insignia n={enMesa} className="" />}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

export function NavTabs({ enMesa }: { enMesa?: number }) {
  return <Navegacion ruta={usePathname()} enMesa={enMesa} />;
}

/** Versión estática (sin leer la URL) mientras carga el contador. */
export function NavTabsEsqueleto() {
  return <Navegacion />;
}
