import { Suspense } from "react";
import { ConfirmarProvider } from "@/components/confirmar";
import { ImpresionProvider } from "@/components/impresion";
import { Logo } from "@/components/logo";
import { NavTabs, NavTabsEsqueleto } from "@/components/nav-tabs";
import { ToastProvider } from "@/components/toast";
import { Esqueleto } from "@/components/ui";
import { getConfig } from "@/lib/datos/config";
import { contarEnMesa } from "@/lib/datos/pedidos";
import { hoy } from "@/lib/datos/hoy";
import { fechaLarga } from "@/lib/negocio/fechas";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <ConfirmarProvider>
        <ImpresionProvider>
          <div className="lg:pl-64 print:hidden">
            <header className="sticky top-0 z-10 border-b border-line bg-card/95 backdrop-blur lg:static lg:border-0 lg:bg-transparent">
              <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-2 lg:px-6 lg:pt-6 lg:pb-0">
                <Logo className="h-11 w-auto lg:hidden" priority />
                <Suspense fallback={<Esqueleto className="ml-auto h-9 w-40" />}>
                  <Encabezado />
                </Suspense>
              </div>
            </header>
            <main className="mx-auto max-w-4xl px-4 pt-4 pb-28 lg:px-6 lg:pb-12">{children}</main>
          </div>
          <Suspense fallback={<NavTabsEsqueleto />}>
            <NavConContador />
          </Suspense>
        </ImpresionProvider>
      </ConfirmarProvider>
    </ToastProvider>
  );
}

async function Encabezado() {
  const [cfg, f] = await Promise.all([getConfig(), hoy()]);
  return (
    <div className="ml-auto text-right leading-tight lg:ml-0 lg:text-left">
      <div className="font-semibold">{cfg.nombre}</div>
      <div className="text-sm text-mut first-letter:uppercase">{fechaLarga(f)}</div>
    </div>
  );
}

async function NavConContador() {
  return <NavTabs enMesa={await contarEnMesa()} />;
}
