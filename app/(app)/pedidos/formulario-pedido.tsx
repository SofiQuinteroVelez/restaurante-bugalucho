"use client";
import { useLayoutEffect, useState, type ComponentProps } from "react";
import { Armador } from "./armador";

/**
 * Formulario de pedido (nuevo o editar) que siempre arranca de los datos que manda el servidor.
 *
 * Con `cacheComponents`, Next.js no desmonta la pantalla al navegar: la oculta con React
 * <Activity> y conserva su estado (ver node_modules/next/dist/docs/app/guides/preserving-ui-state.md).
 * Sin esto, al volver a "Nuevo pedido" aparecía el pedido anterior, y al volver a editar un
 * pedido aparecían cambios sin guardar en vez de lo guardado.
 *
 * - Al ocultarse (guardar, cancelar, cambiar de pestaña, atrás) se descarta el borrador:
 *   la limpieza de useLayoutEffect corre cuando Activity oculta la pantalla.
 * - Al editar, si los datos del pedido cambiaron en el servidor, el formulario se rearma con ellos.
 */
export function FormularioPedido(props: ComponentProps<typeof Armador>) {
  const [visita, setVisita] = useState(0);
  useLayoutEffect(() => () => setVisita((v) => v + 1), []);
  const datos = JSON.stringify([props.pedidoId ?? null, props.inicial]);
  return <Armador key={`${visita}:${datos}`} {...props} />;
}
