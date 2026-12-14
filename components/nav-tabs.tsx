"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/pedidos", icono: "🍽", nombre: "Pedidos" },
  { href: "/pagados", icono: "✅", nombre: "Pagados" },
  { href: "/cocina", icono: "🥩", nombre: "Cocina" },
  { href: "/menu", icono: "📋", nombre: "Menú" },
  { href: "/gastos", icono: "💸", nombre: "Gastos" },
  { href: "/cierre", icono: "🧾", nombre: "Cierre" },
] as const;

export function NavTabs({ enMesa }: { enMesa?: number }) {
  const ruta = usePathname();
  // Mientras se arma un pedido la barra se oculta, como en el prototipo.
  if (ruta === "/pedidos/nuevo" || ruta.endsWith("/editar")) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-white print:hidden">
      {TABS.map((t) => {
        const activo = ruta === t.href || ruta.startsWith(t.href + "/");
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`relative flex-1 px-0.5 pt-2 pb-2 text-center text-[11px] md:text-sm ${
              activo ? "font-bold text-pri" : "text-mut"
            }`}
          >
            <span className="block text-xl">{t.icono}</span>
            {t.nombre}
            {t.href === "/pedidos" && !!enMesa && (
              <i className="absolute top-0.5 right-[18%] rounded-full bg-red px-1.5 text-[11px] text-white not-italic">
                {enMesa}
              </i>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Versión estática (sin leer la URL) mientras carga el contador. */
export function NavTabsEsqueleto() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-white print:hidden">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className="flex-1 px-0.5 pt-2 pb-2 text-center text-[11px] text-mut md:text-sm">
          <span className="block text-xl">{t.icono}</span>
          {t.nombre}
        </Link>
      ))}
    </nav>
  );
}
