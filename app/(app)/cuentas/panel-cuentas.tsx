"use client";
import { ChevronRight, HandCoins, Ticket, UserPlus, Users, Utensils, Wallet } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useState } from "react";
import { Boton, EstadoVacio, Etiqueta, TituloSeccion } from "@/components/ui";
import { NOMBRE_TIPO, TIPOS_PERSONA, type TipoPersona } from "@/lib/negocio/cuentas";
import { fmt } from "@/lib/negocio/dinero";
import {
  DialogoAlmuerzo,
  DialogoPago,
  DialogoPersona,
  DialogoTiquetera,
  type MenuCuentas,
  type PersonaResumen,
} from "./dialogos";

export type Abierto =
  | { d: "almuerzo"; persona?: PersonaResumen }
  | { d: "tiquetera"; persona: PersonaResumen }
  | { d: "pago"; persona: PersonaResumen; todo: boolean }
  | { d: "persona"; persona?: PersonaResumen }
  | null;

/**
 * Estado del diálogo abierto. Al salir de la pantalla (Next la oculta con <Activity> y conserva
 * el estado) se cierra, para no reaparecer al volver.
 */
export function useDialogo() {
  const [abierto, setAbierto] = useState<Abierto>(null);
  useLayoutEffect(() => () => setAbierto(null), []);
  return [abierto, setAbierto] as const;
}

export function Dialogos({
  abierto,
  setAbierto,
  personas,
  menu,
  valoresTiquetera,
}: {
  abierto: Abierto;
  setAbierto: (a: Abierto) => void;
  personas: PersonaResumen[];
  menu: MenuCuentas;
  valoresTiquetera: { cantidad: number; precio: number };
}) {
  const cerrar = () => setAbierto(null);
  if (!abierto) return null;
  switch (abierto.d) {
    case "almuerzo":
      return (
        <DialogoAlmuerzo
          persona={abierto.persona}
          personas={personas}
          menu={menu}
          onCerrar={cerrar}
          onVenderTiquetera={(p) => setAbierto({ d: "tiquetera", persona: p })}
        />
      );
    case "tiquetera":
      return <DialogoTiquetera persona={abierto.persona} valores={valoresTiquetera} onCerrar={cerrar} />;
    case "pago":
      return <DialogoPago persona={abierto.persona} todo={abierto.todo} onCerrar={cerrar} />;
    case "persona":
      return <DialogoPersona persona={abierto.persona} onCerrar={cerrar} />;
  }
}

const TITULO_GRUPO: Record<TipoPersona, string> = {
  trabajador: "Trabajadores",
  tiquetera: "Tiquetera",
  fiado: "Pagan después (fiado)",
};
const ICONO_GRUPO = { trabajador: Users, tiquetera: Ticket, fiado: Wallet } as const;

export function EstadoPersona({ p }: { p: PersonaResumen & { almuerzosMes?: number } }) {
  if (p.tipo === "trabajador")
    return (
      <span className="text-sm text-ink2">
        Hoy: <b>{p.comioHoy}</b>
        {p.almuerzosMes !== undefined && (
          <>
            {" "}
            · Este mes: <b>{p.almuerzosMes}</b>
          </>
        )}
      </span>
    );
  if (p.tipo === "tiquetera")
    return p.restantes > 0 ? (
      <span className="text-sm text-ink2">
        Quedan <b className="text-ink">{p.restantes}</b> almuerzo{p.restantes === 1 ? "" : "s"}
      </span>
    ) : (
      <span className="text-sm font-semibold text-red">Sin almuerzos disponibles</span>
    );
  if (p.deuda > 0)
    return (
      <span className="text-sm text-ink2">
        Debe <b className="text-red">{fmt(p.deuda)}</b>
      </span>
    );
  if (p.deuda < 0)
    return (
      <span className="text-sm text-ink2">
        Saldo a favor <b className="text-ok">{fmt(-p.deuda)}</b>
      </span>
    );
  return <span className="text-sm text-mut">Al día</span>;
}

/** Botones de acción de una persona según su tipo. */
export function AccionesPersona({ p, abrir }: { p: PersonaResumen; abrir: (a: Abierto) => void }) {
  if (!p.activa) return null;
  return (
    <div className="flex flex-wrap gap-2">
      <Boton variante="pri" icono={Utensils} onClick={() => abrir({ d: "almuerzo", persona: p })}>
        Almuerzo
      </Boton>
      {p.tipo === "tiquetera" && (
        <Boton icono={Ticket} onClick={() => abrir({ d: "tiquetera", persona: p })}>
          Vender tiquetera
        </Boton>
      )}
      {p.tipo === "fiado" && p.deuda > 0 && (
        <>
          <Boton icono={HandCoins} onClick={() => abrir({ d: "pago", persona: p, todo: false })}>
            Registrar pago
          </Boton>
          <Boton variante="ok" icono={HandCoins} onClick={() => abrir({ d: "pago", persona: p, todo: true })}>
            Pagar toda la deuda
          </Boton>
        </>
      )}
    </div>
  );
}

type PersonaPanel = PersonaResumen & { almuerzosMes: number };

export function PanelCuentas({
  personas,
  menu,
  valoresTiquetera,
}: {
  personas: PersonaPanel[];
  menu: MenuCuentas;
  valoresTiquetera: { cantidad: number; precio: number };
}) {
  const [abierto, setAbierto] = useDialogo();
  const activas = personas.filter((p) => p.activa);
  const inactivas = personas.filter((p) => !p.activa);

  const tarjeta = (p: PersonaPanel) => (
    <li key={p.id} className="card flex flex-col gap-3">
      <Link href={`/cuentas/${p.id}`} className="-m-1 flex items-center justify-between gap-2 rounded-lg p-1 hover:bg-suave">
        <span className="min-w-0">
          <span className="block font-semibold break-words">{p.nombre}</span>
          <EstadoPersona p={p} />
        </span>
        <ChevronRight size={20} className="shrink-0 text-mut" aria-hidden />
      </Link>
      <AccionesPersona p={p} abrir={setAbierto} />
    </li>
  );

  return (
    <>
      <div className="mb-5 flex flex-col gap-2 sm:flex-row">
        <Boton variante="ok" grande icono={Utensils} className="flex-1" onClick={() => setAbierto({ d: "almuerzo" })}>
          Agregar almuerzo
        </Boton>
        <Boton grande icono={UserPlus} onClick={() => setAbierto({ d: "persona" })}>
          Nueva persona
        </Boton>
      </div>

      {!personas.length && (
        <EstadoVacio icono={Users} titulo="Todavía no hay personas">
          Crea trabajadores, clientes con tiquetera o clientes que pagan después.
        </EstadoVacio>
      )}

      {TIPOS_PERSONA.map((t) => {
        const grupo = activas.filter((p) => p.tipo === t);
        if (!grupo.length) return null;
        return (
          <section key={t} className="mb-5">
            <TituloSeccion icono={ICONO_GRUPO[t]}>
              {TITULO_GRUPO[t]} <Etiqueta>{grupo.length}</Etiqueta>
            </TituloSeccion>
            <ul className="grid gap-3 md:grid-cols-2">{grupo.map(tarjeta)}</ul>
          </section>
        );
      })}

      {inactivas.length > 0 && (
        <details className="mb-5">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-ink2">
            Personas inactivas ({inactivas.length})
          </summary>
          <ul className="mt-2 card divide-y divide-line py-1">
            {inactivas.map((p) => (
              <li key={p.id}>
                <Link href={`/cuentas/${p.id}`} className="flex min-h-12 items-center justify-between gap-2 py-2 hover:text-pri">
                  <span>{p.nombre}</span>
                  <span className="text-sm text-mut">{NOMBRE_TIPO[p.tipo]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}

      <Dialogos abierto={abierto} setAbierto={setAbierto} personas={personas} menu={menu} valoresTiquetera={valoresTiquetera} />
    </>
  );
}
