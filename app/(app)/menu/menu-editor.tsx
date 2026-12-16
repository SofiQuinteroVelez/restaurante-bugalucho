"use client";
import { Coffee, Copy, Plus, Store, Ticket, Trash2, UtensilsCrossed, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { useConfirmar } from "@/components/confirmar";
import { Boton, Campo, ErrorCampo, ICONO } from "@/components/ui";
import { useAccion } from "@/components/use-accion";
import type { ItemMenu, MenuDia } from "@/lib/datos/menu";
import type { ListaMenu } from "@/lib/negocio/menu";
import { CampoEntero, CampoTexto } from "@/components/campos";
import { leerPesos } from "@/lib/negocio/dinero";
import {
  agregarItem,
  agregarOpcion,
  copiarMenuUltimoDia,
  editarItem,
  guardarNombre,
  guardarPrecioAlmuerzo,
  guardarPrecioSinSopa,
  guardarRecargoDomicilio,
  quitarItem,
  quitarOpcion,
} from "./actions";
import { guardarValoresTiquetera } from "../cuentas/actions";

type Props = {
  menu: MenuDia;
  puedeCopiar: boolean;
  desayunos: ItemMenu[];
  adiciones: ItemMenu[];
  nombre: string;
  tiquetera: { cantidad: number; precio: number };
};

export function MenuEditor({ menu, puedeCopiar, desayunos, adiciones, nombre, tiquetera }: Props) {
  const { run, pendiente } = useAccion();
  return (
    <>
      <Seccion titulo="Menú del día" icono={UtensilsCrossed}>
        {puedeCopiar && (
          <Boton icono={Copy} className="mb-1" disabled={pendiente} onClick={() => run(copiarMenuUltimoDia, "Menú copiado")}>
            Copiar del último día
          </Boton>
        )}
        <Chips lista="sopas" etiqueta="Sopas de hoy" valores={menu.sopas} />
        <Chips lista="principios" etiqueta="Principios de hoy" valores={menu.principios} />
        <Chips lista="jugos" etiqueta="Jugos de hoy" valores={menu.jugos} />
        <div className="mt-2 grid gap-x-4 sm:grid-cols-3">
          <Campo etiqueta="Precio del almuerzo" htmlFor="precio-alm">
            <CampoEntero
              id="precio-alm"
              valor={menu.precioAlmuerzo}
              onGuardar={(p) => run(() => guardarPrecioAlmuerzo(p), "Precio actualizado")}
            />
          </Campo>
          <Campo etiqueta="Precio del almuerzo sin sopa" htmlFor="precio-sin-sopa">
            <CampoEntero
              id="precio-sin-sopa"
              valor={menu.precioSinSopa}
              onGuardar={(p) => run(() => guardarPrecioSinSopa(p), "Precio sin sopa actualizado")}
            />
          </Campo>
          <Campo etiqueta="Recargo por domicilio (por almuerzo y desayuno)" htmlFor="recargo-dom">
            <CampoEntero
              id="recargo-dom"
              valor={menu.recargoDomicilio}
              onGuardar={(r) => run(() => guardarRecargoDomicilio(r), "Recargo actualizado")}
            />
          </Campo>
        </div>
        <p className="mt-3 text-sm text-mut">
          Las carnes y su cantidad las pone cocina en la pestaña <b className="text-ink2">Cocina</b>.
        </p>
      </Seccion>

      <Seccion titulo="Desayunos (fijos)" icono={Coffee}>
        <Filas tipo="desayuno" items={desayunos} />
      </Seccion>

      <Seccion titulo="Adiciones" icono={Plus}>
        <Filas tipo="adicion" items={adiciones} />
      </Seccion>

      <Seccion titulo="Tiquetera" icono={Ticket}>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Campo etiqueta="Almuerzos por tiquetera" htmlFor="tiq-cant" className="[&_.lbl]:mt-0">
            <CampoEntero
              id="tiq-cant"
              valor={tiquetera.cantidad}
              onGuardar={(c) => run(() => guardarValoresTiquetera({ cantidad: c, precio: tiquetera.precio }), "Tiquetera actualizada")}
            />
          </Campo>
          <Campo etiqueta="Precio de la tiquetera" htmlFor="tiq-precio" className="[&_.lbl]:mt-0">
            <CampoEntero
              id="tiq-precio"
              valor={tiquetera.precio}
              onGuardar={(p) => run(() => guardarValoresTiquetera({ cantidad: tiquetera.cantidad, precio: p }), "Tiquetera actualizada")}
            />
          </Campo>
        </div>
        <p className="mt-3 text-sm text-mut">Son los valores que se proponen al vender; se pueden cambiar en cada venta.</p>
      </Seccion>

      <Seccion titulo="Restaurante" icono={Store}>
        <Campo etiqueta="Nombre (sale en el ticket)" htmlFor="nombre-resto" className="[&_.lbl]:mt-0">
          <CampoTexto
            id="nombre-resto"
            valor={nombre}
            onGuardar={(n) => run(() => guardarNombre(n), "Nombre guardado")}
          />
        </Campo>
      </Seccion>
    </>
  );
}

function Seccion({ titulo, icono: Icono, children }: { titulo: string; icono: LucideIcon; children: React.ReactNode }) {
  return (
    <section className="card">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <Icono size={ICONO} className="text-pri" aria-hidden />
        {titulo}
      </h2>
      {children}
    </section>
  );
}

function Chips({ lista, etiqueta, valores }: { lista: ListaMenu; etiqueta: string; valores: string[] }) {
  const { run, pendiente } = useAccion();
  const [nuevo, setNuevo] = useState("");
  const id = `nueva-${lista}`;
  const agregar = async () => {
    const valor = nuevo.trim();
    if (!valor) return;
    const r = await run(() => agregarOpcion({ lista, valor }));
    if (r.ok) setNuevo("");
  };
  return (
    <div className="mb-4">
      <label className="lbl" htmlFor={id}>
        {etiqueta}
      </label>
      <ul className="flex flex-wrap gap-2" aria-label={etiqueta}>
        {valores.length ? (
          valores.map((v) => (
            <li key={v} className="flex min-h-11 items-center gap-0.5 rounded-full border border-line bg-suave pl-4 text-[15px] font-medium text-ink2">
              {v}
              <button
                type="button"
                aria-label={`Quitar ${v}`}
                className="flex h-11 w-11 items-center justify-center rounded-full text-mut transition-colors duration-150 hover:bg-red-suave hover:text-red disabled:opacity-50"
                disabled={pendiente}
                onClick={() => run(() => quitarOpcion({ lista, valor: v }))}
              >
                <X size={18} aria-hidden />
              </button>
            </li>
          ))
        ) : (
          <li className="text-sm text-mut">Aún no hay opciones</li>
        )}
      </ul>
      <div className="mt-2 flex gap-2">
        <input
          id={id}
          className="inp flex-1"
          placeholder="Agregar…"
          value={nuevo}
          onChange={(e) => setNuevo(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              agregar();
            }
          }}
        />
        <Boton icono={Plus} disabled={pendiente} onClick={agregar}>
          Agregar
        </Boton>
      </div>
    </div>
  );
}

function Filas({ tipo, items }: { tipo: "desayuno" | "adicion"; items: ItemMenu[] }) {
  const { run, pendiente } = useAccion();
  const confirmar = useConfirmar();
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const [error, setError] = useState<string | null>(null);
  const agregar = async () => {
    const p = leerPesos(precio);
    if (!nombre.trim() || p === null) {
      setError("Escribe nombre y precio");
      return;
    }
    setError(null);
    const r = await run(() => agregarItem({ tipo, nombre: nombre.trim(), precio: p }));
    if (r.ok) {
      setNombre("");
      setPrecio("");
    }
  };
  const alEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      agregar();
    }
  };
  const grid = "grid grid-cols-[minmax(0,1fr)_92px_48px] gap-2 sm:grid-cols-[minmax(0,1fr)_140px_48px]";
  const quitar = async (it: ItemMenu) => {
    const ok = await confirmar({
      titulo: `¿Quitar "${it.nombre}" del menú?`,
      mensaje: "Los pedidos que ya lo tienen no cambian.",
      confirmar: "Quitar",
      peligro: true,
      icono: Trash2,
    });
    if (ok) run(() => quitarItem(it.id));
  };
  const idN = `nuevo-${tipo}-nombre`;
  const idP = `nuevo-${tipo}-precio`;
  return (
    <>
      {items.length > 0 && (
        <div className={`${grid} mb-1 text-sm font-semibold text-ink2`} aria-hidden>
          <span>Nombre</span>
          <span>Precio</span>
        </div>
      )}
      <ul className="divide-y divide-line">
        {items.map((it) => (
          <li key={it.id} className="py-2">
            <div className={grid}>
              <CampoTexto
                aria-label={`Nombre de ${it.nombre}`}
                valor={it.nombre}
                onGuardar={(n) => run(() => editarItem({ id: it.id, nombre: n }))}
              />
              <CampoEntero
                aria-label={`Precio de ${it.nombre}`}
                valor={it.precio}
                onGuardar={(p) => run(() => editarItem({ id: it.id, precio: p }))}
              />
              <Boton
                variante="pel"
                icono={Trash2}
                soloIcono
                className="!min-h-12 !w-12"
                aria-label={`Quitar ${it.nombre}`}
                title="Quitar"
                disabled={pendiente}
                onClick={() => quitar(it)}
              />
            </div>
            {tipo === "desayuno" && (
              <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-ink2">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-pri"
                  checked={it.llevaCarne}
                  disabled={pendiente}
                  onChange={(e) => run(() => editarItem({ id: it.id, llevaCarne: e.target.checked }))}
                />
                Lleva carne (se elige una carne del día por cada unidad)
              </label>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-3 rounded-xl bg-suave p-3">
        <div className={grid}>
          <div>
            <label className="sr-only" htmlFor={idN}>
              Nombre
            </label>
            <input
              id={idN}
              className="inp"
              placeholder="Nombre"
              value={nombre}
              aria-invalid={!!error && !nombre.trim()}
              onChange={(e) => setNombre(e.target.value)}
              onKeyDown={alEnter}
            />
          </div>
          <div>
            <label className="sr-only" htmlFor={idP}>
              Precio
            </label>
            <input
              id={idP}
              className="inp"
              inputMode="numeric"
              placeholder="Precio"
              value={precio}
              aria-invalid={!!error && leerPesos(precio) === null}
              onChange={(e) => setPrecio(e.target.value)}
              onKeyDown={alEnter}
            />
          </div>
          <Boton
            variante="pri"
            icono={Plus}
            soloIcono
            className="!min-h-12 !w-12"
            aria-label={tipo === "desayuno" ? "Agregar desayuno" : "Agregar adición"}
            disabled={pendiente}
            onClick={agregar}
          />
        </div>
        {error && <ErrorCampo>{error}</ErrorCampo>}
      </div>
    </>
  );
}
