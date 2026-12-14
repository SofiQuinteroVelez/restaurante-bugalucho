import { Suspense } from "react";
import { ImpresionProvider } from "@/components/impresion";
import { Logo } from "@/components/logo";
import { NavTabs, NavTabsEsqueleto } from "@/components/nav-tabs";
import { ToastProvider } from "@/components/toast";
import { getConfig } from "@/lib/datos/config";
import { contarEnMesa } from "@/lib/datos/pedidos";
import { hoy } from "@/lib/datos/hoy";
import { fechaLarga } from "@/lib/negocio/fechas";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <ImpresionProvider>
        <header className="flex items-center justify-between gap-3 bg-pri px-4 py-2 text-white print:hidden">
          <Logo className="h-12 w-auto" priority />
          <Suspense fallback={null}>
            <Encabezado />
          </Suspense>
        </header>
        <main className="mx-auto max-w-3xl p-3 pb-28 print:hidden">{children}</main>
        <Suspense fallback={<NavTabsEsqueleto />}>
          <NavConContador />
        </Suspense>
      </ImpresionProvider>
    </ToastProvider>
  );
}

async function Encabezado() {
  const [cfg, f] = await Promise.all([getConfig(), hoy()]);
  return (
    <div className="text-right leading-tight">
      <div className="text-lg font-bold">{cfg.nombre}</div>
      <small className="opacity-90">{fechaLarga(f)}</small>
    </div>
  );
}

async function NavConContador() {
  return <NavTabs enMesa={await contarEnMesa()} />;
}
