"use client";
import type { LucideIcon } from "lucide-react";
import { Banknote, CircleCheck, HandCoins, Minus, Plus, QrCode, Search, Ticket, UserPlus, Utensils } from "lucide-react";
import { useState } from "react";
import { useConfirmar } from "@/components/confirmar";
import { Modal } from "@/components/modal";
import { Aviso, Boton, Campo, ICONO } from "@/components/ui";
import { useAccion } from "@/components/use-accion";
import type { MetodoPago } from "@/lib/negocio/cierre";
import {
  MAX_CANT_ALMUERZO,
  NOMBRE_TIPO,
  precioAlmuerzoCuenta,
  TIPOS_PERSONA,
  type TipoPersona,
} from "@/lib/negocio/cuentas";
import { fmt, leerPesos } from "@/lib/negocio/dinero";
import type { StockCarne } from "@/lib/negocio/stock";
import { crearPersona, editarPersona, registrarAlmuerzo, registrarPago, venderTiquetera } from "./actions";

/** Lo que las pantallas saben de una persona para los diálogos. */
export type PersonaResumen = {
  id: string;
  nombre: string;
  tipo: TipoPersona;
  activa: boolean;
  restantes: number;
  deuda: number;
  comioHoy: number;
};

export type MenuCuentas = {
  sopas: string[];
  principios: string[];
  jugos: string[];
  precioAlmuerzo: number;
  precioSinSopa: number;
  stock: StockCarne[];
};

// ---------- Piezas comunes ----------

function SelectorMetodo({ valor, onCambiar }: { valor: MetodoPago; onCambiar: (m: MetodoPago) => void }) {
  const seg = (m: MetodoPago, txt: string, Icono: LucideIcon, activo: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={valor === m}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 font-semibold transition-colors duration-150 ${
        valor === m ? activo : "border-line bg-card text-ink2 hover:border-borde"
      }`}
      onClick={() => onCambiar(m)}
    >
      <Icono size={ICONO} aria-hidden />
      {txt}
    </button>
  );
  return (
    <div className="mt-3">
      <span className="lbl">Forma de pago</span>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Forma de pago">
        {seg("efectivo", "Efectivo", Banknote, "border-ok bg-ok-suave text-ok")}
        {seg("qr", "QR", QrCode, "border-qr bg-qr-suave text-qr")}
      </div>
    </div>
  );
}

function SelectorTipo({ valor, onCambiar }: { valor: TipoPersona; onCambiar: (t: TipoPersona) => void }) {
  return (
    <div className="mt-3">
      <span className="lbl" id="tipo-persona">
        Tipo
      </span>
      <div className="grid gap-2" role="radiogroup" aria-labelledby="tipo-persona">
        {TIPOS_PERSONA.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={valor === t}
            className={`min-h-12 rounded-xl border-2 px-3 text-left font-semibold transition-colors duration-150 ${
              valor === t ? "border-pri bg-pri-suave text-pri-hover" : "border-line bg-card text-ink2 hover:border-borde"
            }`}
            onClick={() => onCambiar(t)}
          >
            {NOMBRE_TIPO[t]}
          </button>
        ))}
      </div>
    </div>
  );
}

function Pie({ onCerrar, children }: { onCerrar: () => void; children: React.ReactNode }) {
  return (
    <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
      <Boton onClick={onCerrar}>Cancelar</Boton>
      {children}
    </div>
  );
}

// ---------- Persona ----------

/** Crear una persona, o editar nombre, tipo y si está activa. */
export function DialogoPersona({
  persona,
  onCerrar,
  onCreada,
}: {
  persona?: PersonaResumen;
  onCerrar: () => void;
  onCreada?: (p: PersonaResumen) => void;
}) {
  const { run, pendiente } = useAccion();
  const [nombre, setNombre] = useState(persona?.nombre ?? "");
  const [tipo, setTipo] = useState<TipoPersona>(persona?.tipo ?? "trabajador");
  const [activa, setActiva] = useState(persona?.activa ?? true);
  const [error, setError] = useState<string>();

  const guardar = async () => {
    const n = nombre.trim();
    if (!n) return setError("Escribe el nombre");
    if (persona) {
      const r = await run(() => editarPersona({ id: persona.id, nombre: n, tipo, activa }), "Cambios guardados");
      if (r.ok) onCerrar();
    } else {
      const r = await run(() => crearPersona({ nombre: n, tipo }), "Persona creada");
      if (r.ok) {
        onCreada?.({ id: r.data, nombre: n, tipo, activa: true, restantes: 0, deuda: 0, comioHoy: 0 });
        onCerrar();
      }
    }
  };

  return (
    <Modal titulo={persona ? `Editar ${persona.nombre}` : "Nueva persona"} icono={UserPlus} onCerrar={onCerrar}>
      <Campo etiqueta="Nombre" htmlFor="persona-nombre" error={error}>
        <input
          id="persona-nombre"
          className="inp"
          value={nombre}
          maxLength={80}
          aria-invalid={!!error}
          aria-describedby={error ? "persona-nombre-error" : undefined}
          onChange={(e) => {
            setNombre(e.target.value);
            setError(undefined);
          }}
          onKeyDown={(e) => e.key === "Enter" && guardar()}
        />
      </Campo>
      <SelectorTipo valor={tipo} onCambiar={setTipo} />
      {persona && persona.tipo !== tipo && (
        <Aviso tono="info" className="mt-3">
          Los almuerzos ya registrados conservan el tipo con que se guardaron.
        </Aviso>
      )}
      {persona && (
        <label className="mt-3 flex min-h-12 items-center gap-3 font-medium">
          <input type="checkbox" className="h-5 w-5 accent-[var(--color-pri)]" checked={activa} onChange={(e) => setActiva(e.target.checked)} />
          Activa (aparece en la lista para registrar almuerzos)
        </label>
      )}
      <Pie onCerrar={onCerrar}>
        <Boton variante="pri" grande icono={CircleCheck} className="flex-1" disabled={pendiente} onClick={guardar}>
          {persona ? "Guardar" : "Crear persona"}
        </Boton>
      </Pie>
    </Modal>
  );
}

// ---------- Almuerzo ----------

function SelectorPersona({
  personas,
  onElegir,
  onNueva,
}: {
  personas: PersonaResumen[];
  onElegir: (p: PersonaResumen) => void;
  onNueva: () => void;
}) {
  const [q, setQ] = useState("");
  const activas = personas.filter((p) => p.activa && p.nombre.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <div className="relative">
        <label htmlFor="buscar-persona" className="sr-only">
          Buscar persona
        </label>
        <Search size={20} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mut" aria-hidden />
        <input
          id="buscar-persona"
          className="inp pl-11"
          placeholder="Buscar por nombre…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line">
        {activas.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-suave"
              onClick={() => onElegir(p)}
            >
              <span className="font-medium">{p.nombre}</span>
              <span className="text-sm text-mut">{NOMBRE_TIPO[p.tipo]}</span>
            </button>
          </li>
        ))}
        {!activas.length && (
          <li className="px-3 py-3 text-sm text-mut">{q.trim() ? "No hay personas con ese nombre." : "Todavía no hay personas."}</li>
        )}
      </ul>
      <Boton icono={UserPlus} className="mt-3 w-full" onClick={onNueva}>
        Nueva persona
      </Boton>
    </>
  );
}

function selectLista(id: string, etiqueta: string, sinTexto: string, lista: string[], valor: string | null, onCambiar: (v: string | null) => void) {
  return (
    <Campo etiqueta={etiqueta} htmlFor={id}>
      <select id={id} className="inp" value={valor ?? ""} onChange={(e) => onCambiar(e.target.value || null)}>
        <option value="">{sinTexto}</option>
        {lista.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </Campo>
  );
}

/**
 * Registrar almuerzo(s) de hoy. Sin `persona` primero se elige (o se crea) a quién.
 * El servidor recalcula todo; aquí solo se muestra lo que va a pasar.
 */
export function DialogoAlmuerzo({
  persona: inicial,
  personas,
  menu,
  onCerrar,
  onVenderTiquetera,
}: {
  persona?: PersonaResumen;
  personas: PersonaResumen[];
  menu: MenuCuentas;
  onCerrar: () => void;
  onVenderTiquetera: (p: PersonaResumen) => void;
}) {
  const { run, pendiente } = useAccion();
  const confirmar = useConfirmar();
  const [persona, setPersona] = useState(inicial);
  const [creando, setCreando] = useState(false);
  const [sopa, setSopa] = useState<string | null>(null);
  const [principio, setPrincipio] = useState<string | null>(null);
  const [carne, setCarne] = useState<string | null>(null);
  const [jugo, setJugo] = useState<string | null>(null);
  const [notas, setNotas] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [errorCarne, setErrorCarne] = useState<string>();

  if (creando)
    return (
      <DialogoPersona
        onCerrar={() => setCreando(false)}
        onCreada={(p) => {
          setPersona(p);
          setCreando(false);
        }}
      />
    );

  if (!persona)
    return (
      <Modal titulo="Agregar almuerzo" icono={Utensils} onCerrar={onCerrar}>
        <p className="mb-3 text-sm text-ink2">¿De quién es el almuerzo?</p>
        <SelectorPersona personas={personas} onElegir={setPersona} onNueva={() => setCreando(true)} />
      </Modal>
    );

  const sinCupo = persona.tipo === "tiquetera" && persona.restantes <= 0;
  const { precio, precioReferencia } = precioAlmuerzoCuenta(persona.tipo, sopa, menu);

  const guardar = async () => {
    if (menu.stock.length && !carne) return setErrorCarne("Elige la carne");
    if (persona.tipo === "tiquetera" && cantidad > persona.restantes) return;
    const enviar = (confirmadoDuplicado: boolean, confirmadoStock: boolean) =>
      run(() =>
        registrarAlmuerzo({
          personaId: persona.id,
          confirmadoDuplicado,
          confirmadoStock,
          almuerzo: { sopa, principio, carneDiaId: carne, jugo, notas, cantidad },
        }),
      );
    let dup = false;
    let stk = false;
    for (;;) {
      const r = await enviar(dup, stk);
      if (!r.ok) return;
      if (r.data.estado === "guardado") break;
      if (r.data.estado === "duplicado") {
        const ok = await confirmar({
          titulo: `${r.data.nombre} ya almorzó hoy`,
          mensaje: `Ya tiene ${r.data.yaHoy} almuerzo${r.data.yaHoy === 1 ? "" : "s"} registrado${r.data.yaHoy === 1 ? "" : "s"} hoy. ¿Registrar otro?`,
          confirmar: "Registrar otro",
        });
        if (!ok) return;
        dup = true;
      } else {
        const ok = await confirmar({
          titulo: "No alcanza la carne",
          mensaje: r.data.excesos
            .map((e) => `${e.nombre}: pides ${e.pedidas} y ${e.quedan <= 0 ? "no queda ninguna" : `quedan ${e.quedan}`}`)
            .join(". "),
          confirmar: "Registrar de todas formas",
        });
        if (!ok) return;
        stk = true;
      }
    }
    onCerrar();
  };

  const textoPrecio =
    persona.tipo === "fiado"
      ? `Suma a la deuda: ${fmt(precio * cantidad)}`
      : persona.tipo === "trabajador"
        ? `Almuerzo de trabajador: no se cobra (valor ${fmt(precioReferencia * cantidad)})`
        : `Descuenta ${cantidad} de la tiquetera (quedan ${persona.restantes})`;

  return (
    <Modal titulo={`Almuerzo de ${persona.nombre}`} icono={Utensils} onCerrar={onCerrar}>
      <div className="max-h-[70vh] overflow-y-auto pr-1">
        <p className="mb-2 text-sm text-mut">{NOMBRE_TIPO[persona.tipo]} · hoy</p>
        {sinCupo ? (
          <>
            <Aviso tono="peligro">La tiquetera no tiene almuerzos disponibles. Vende una nueva para registrar el almuerzo.</Aviso>
            <Pie onCerrar={onCerrar}>
              <Boton variante="pri" grande icono={Ticket} className="flex-1" onClick={() => onVenderTiquetera(persona)}>
                Vender tiquetera
              </Boton>
            </Pie>
          </>
        ) : (
          <>
            {persona.comioHoy > 0 && persona.tipo !== "fiado" && (
              <Aviso>Ya tiene {persona.comioHoy} almuerzo(s) registrado(s) hoy.</Aviso>
            )}
            {selectLista("al-sopa", "Sopa", "Sin sopa", menu.sopas, sopa, setSopa)}
            {selectLista("al-principio", "Principio", "Sin principio", menu.principios, principio, setPrincipio)}
            <Campo etiqueta="Carne" htmlFor="al-carne" error={errorCarne} className="mt-3">
              <select
                id="al-carne"
                className="inp"
                value={carne ?? ""}
                aria-invalid={!!errorCarne}
                aria-describedby={errorCarne ? "al-carne-error" : undefined}
                onChange={(e) => {
                  setCarne(e.target.value || null);
                  setErrorCarne(undefined);
                }}
              >
                <option value="">{menu.stock.length ? "Elegir carne…" : "Sin carnes registradas hoy"}</option>
                {menu.stock.map((c) => (
                  <option key={c.id} value={c.id} disabled={c.quedan <= 0 && carne !== c.id}>
                    {c.nombre}
                    {c.quedan > 0 ? ` (quedan ${c.quedan})` : " (agotada)"}
                  </option>
                ))}
              </select>
            </Campo>
            {selectLista("al-jugo", "Jugo", "Sin jugo", menu.jugos, jugo, setJugo)}
            <Campo etiqueta="Notas (opcional)" htmlFor="al-notas" className="mt-3">
              <input id="al-notas" className="inp" maxLength={200} value={notas} onChange={(e) => setNotas(e.target.value)} />
            </Campo>
            <div className="mt-3">
              <span className="lbl" id="al-cant">
                Cantidad
              </span>
              <div className="flex items-center gap-3" role="group" aria-labelledby="al-cant">
                <Boton soloIcono icono={Minus} aria-label="Uno menos" disabled={cantidad <= 1} onClick={() => setCantidad((c) => c - 1)} />
                <span className="min-w-8 text-center text-2xl font-bold" aria-live="polite">
                  {cantidad}
                </span>
                <Boton
                  soloIcono
                  icono={Plus}
                  aria-label="Uno más"
                  disabled={cantidad >= MAX_CANT_ALMUERZO}
                  onClick={() => setCantidad((c) => c + 1)}
                />
              </div>
            </div>
            {persona.tipo === "tiquetera" && cantidad > persona.restantes ? (
              <Aviso tono="peligro" className="mt-3">
                Solo quedan {persona.restantes} almuerzo(s) en la tiquetera. Vende una nueva.
              </Aviso>
            ) : (
              <div className="mt-3 rounded-xl bg-suave px-4 py-3 text-sm font-medium">{textoPrecio}</div>
            )}
            <Pie onCerrar={onCerrar}>
              <Boton
                variante="ok"
                grande
                icono={CircleCheck}
                className="flex-1"
                disabled={pendiente || (persona.tipo === "tiquetera" && cantidad > persona.restantes)}
                onClick={guardar}
              >
                Registrar almuerzo
              </Boton>
            </Pie>
          </>
        )}
      </div>
    </Modal>
  );
}

// ---------- Tiquetera ----------

export function DialogoTiquetera({
  persona,
  valores,
  onCerrar,
}: {
  persona: PersonaResumen;
  valores: { cantidad: number; precio: number };
  onCerrar: () => void;
}) {
  const { run, pendiente } = useAccion();
  const [cantidad, setCantidad] = useState(String(valores.cantidad));
  const [precio, setPrecio] = useState(fmt(valores.precio));
  const [metodo, setMetodo] = useState<MetodoPago>("efectivo");
  const [errores, setErrores] = useState<{ cantidad?: string; precio?: string }>({});

  const vender = async () => {
    const c = Number(cantidad);
    const p = leerPesos(precio);
    const e = {
      cantidad: Number.isInteger(c) && c >= 1 && c <= 100 ? undefined : "Entre 1 y 100 almuerzos",
      precio: p !== null ? undefined : "Escribe el precio",
    };
    setErrores(e);
    if (e.cantidad || e.precio || p === null) return;
    const r = await run(() => venderTiquetera({ personaId: persona.id, cantidad: c, precio: p, metodoPago: metodo }), "Tiquetera vendida");
    if (r.ok) onCerrar();
  };

  return (
    <Modal titulo={`Vender tiquetera a ${persona.nombre}`} icono={Ticket} onCerrar={onCerrar}>
      {persona.restantes > 0 && (
        <p className="mb-2 text-sm text-ink2">Todavía le quedan {persona.restantes} almuerzo(s); se usarán primero.</p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Almuerzos" htmlFor="tq-cant" error={errores.cantidad}>
          <input
            id="tq-cant"
            className="inp"
            inputMode="numeric"
            value={cantidad}
            aria-invalid={!!errores.cantidad}
            aria-describedby={errores.cantidad ? "tq-cant-error" : undefined}
            onChange={(e) => setCantidad(e.target.value.replace(/\D/g, ""))}
          />
        </Campo>
        <Campo etiqueta="Precio" htmlFor="tq-precio" error={errores.precio}>
          <input
            id="tq-precio"
            className="inp"
            inputMode="numeric"
            value={precio}
            aria-invalid={!!errores.precio}
            aria-describedby={errores.precio ? "tq-precio-error" : undefined}
            onChange={(e) => setPrecio(e.target.value)}
          />
        </Campo>
      </div>
      <SelectorMetodo valor={metodo} onCambiar={setMetodo} />
      <p className="mt-3 text-sm text-mut">La venta cuenta como ingreso de hoy.</p>
      <Pie onCerrar={onCerrar}>
        <Boton variante="ok" grande icono={CircleCheck} className="flex-1" disabled={pendiente} onClick={vender}>
          Vender tiquetera
        </Boton>
      </Pie>
    </Modal>
  );
}

// ---------- Pago ----------

/** Registrar un pago de fiado. Con `todo` se propone pagar toda la deuda. */
export function DialogoPago({ persona, todo, onCerrar }: { persona: PersonaResumen; todo?: boolean; onCerrar: () => void }) {
  const { run, pendiente } = useAccion();
  const [monto, setMonto] = useState(todo ? fmt(persona.deuda) : "");
  const [metodo, setMetodo] = useState<MetodoPago>("efectivo");
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string>();

  const pagar = async () => {
    const m = leerPesos(monto);
    if (!m) return setError("Escribe un monto mayor que 0");
    if (m > persona.deuda) return setError(`El pago no puede ser mayor que la deuda (${fmt(persona.deuda)})`);
    const r = await run(() => registrarPago({ personaId: persona.id, monto: m, metodoPago: metodo, nota }), "Pago registrado");
    if (r.ok) onCerrar();
  };

  return (
    <Modal titulo={`${todo ? "Pagar toda la deuda" : "Registrar pago"} · ${persona.nombre}`} icono={HandCoins} onCerrar={onCerrar}>
      <div className="mb-3 rounded-xl bg-suave px-4 py-3">
        <div className="text-sm font-medium text-mut">Debe</div>
        <div className="text-3xl font-bold tracking-tight text-red">{fmt(persona.deuda)}</div>
      </div>
      <Campo etiqueta="Monto" htmlFor="pago-monto" error={error}>
        <input
          id="pago-monto"
          className="inp big-in"
          inputMode="numeric"
          placeholder="$0"
          value={monto}
          aria-invalid={!!error}
          aria-describedby={error ? "pago-monto-error" : undefined}
          onChange={(e) => {
            setMonto(e.target.value);
            setError(undefined);
          }}
        />
      </Campo>
      <SelectorMetodo valor={metodo} onCambiar={setMetodo} />
      <Campo etiqueta="Nota (opcional)" htmlFor="pago-nota" className="mt-3">
        <input id="pago-nota" className="inp" maxLength={200} value={nota} onChange={(e) => setNota(e.target.value)} />
      </Campo>
      <Pie onCerrar={onCerrar}>
        <Boton variante="ok" grande icono={CircleCheck} className="flex-1" disabled={pendiente} onClick={pagar}>
          Registrar pago
        </Boton>
      </Pie>
    </Modal>
  );
}
