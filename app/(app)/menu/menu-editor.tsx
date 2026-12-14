"use client";
import { useState } from "react";
import { useToast } from "@/components/toast";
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

type Props = {
  menu: MenuDia;
  puedeCopiar: boolean;
  desayunos: ItemMenu[];
  adiciones: ItemMenu[];
  nombre: string;
};

export function MenuEditor({ menu, puedeCopiar, desayunos, adiciones, nombre }: Props) {
  const { run, pendiente } = useAccion();
  return (
    <>
      <section className="card">
        <h3 className="mb-1.5 font-bold">Menú del día</h3>
        {puedeCopiar && (
          <button className="btn mb-2" disabled={pendiente} onClick={() => run(copiarMenuUltimoDia, "Menú copiado")}>
            Copiar del último día
          </button>
        )}
        <label className="lbl">Sopas de hoy</label>
        <Chips lista="sopas" valores={menu.sopas} />
        <label className="lbl mt-3.5">Principios de hoy</label>
        <Chips lista="principios" valores={menu.principios} />
        <label className="lbl mt-3.5">Jugos de hoy</label>
        <Chips lista="jugos" valores={menu.jugos} />
        <div className="mt-3.5 grid gap-x-3 sm:grid-cols-2">
          <div>
            <label className="lbl" htmlFor="precio-alm">
              Precio del almuerzo
            </label>
            <CampoEntero
              id="precio-alm"
              valor={menu.precioAlmuerzo}
              onGuardar={(p) => run(() => guardarPrecioAlmuerzo(p), "Precio actualizado")}
            />
          </div>
          <div>
            <label className="lbl" htmlFor="precio-sin-sopa">
              Precio del almuerzo sin sopa
            </label>
            <CampoEntero
              id="precio-sin-sopa"
              valor={menu.precioSinSopa}
              onGuardar={(p) => run(() => guardarPrecioSinSopa(p), "Precio sin sopa actualizado")}
            />
          </div>
          <div>
            <label className="lbl" htmlFor="recargo-dom">
              Recargo por domicilio (por almuerzo y desayuno)
            </label>
            <CampoEntero
              id="recargo-dom"
              valor={menu.recargoDomicilio}
              onGuardar={(r) => run(() => guardarRecargoDomicilio(r), "Recargo actualizado")}
            />
          </div>
        </div>
        <p className="mt-2 text-[13px] text-mut">
          Las carnes y su cantidad las pone cocina en la pestaña <b>Cocina</b>.
        </p>
      </section>

      <section className="card">
        <h3 className="mb-1.5 font-bold">Desayunos (fijos)</h3>
        <Filas tipo="desayuno" items={desayunos} />
      </section>

      <section className="card">
        <h3 className="mb-1.5 font-bold">Adiciones</h3>
        <Filas tipo="adicion" items={adiciones} />
      </section>

      <section className="card">
        <h3 className="mb-1.5 font-bold">Restaurante</h3>
        <label className="lbl" htmlFor="nombre-resto">
          Nombre (sale en el ticket)
        </label>
        <CampoTexto
          id="nombre-resto"
          valor={nombre}
          onGuardar={(n) => run(() => guardarNombre(n), "Nombre guardado")}
        />
      </section>
    </>
  );
}

function Chips({ lista, valores }: { lista: ListaMenu; valores: string[] }) {
  const { run, pendiente } = useAccion();
  const [nuevo, setNuevo] = useState("");
  const agregar = async () => {
    const valor = nuevo.trim();
    if (!valor) return;
    const r = await run(() => agregarOpcion({ lista, valor }));
    if (r.ok) setNuevo("");
  };
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {valores.length ? (
          valores.map((v) => (
            <span key={v} className="flex items-center gap-1 rounded-full bg-[#f1ede2] py-1 pr-1 pl-3 text-sm">
              {v}
              <button
                aria-label={`Quitar ${v}`}
                className="h-8 w-8 rounded-full text-base text-red"
                disabled={pendiente}
                onClick={() => run(() => quitarOpcion({ lista, valor: v }))}
              >
                ×
              </button>
            </span>
          ))
        ) : (
          <small className="text-mut">Aún no hay opciones</small>
        )}
      </div>
      <div className="mt-1.5 flex gap-2">
        <input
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
        <button className="btn" disabled={pendiente} onClick={agregar}>
          Agregar
        </button>
      </div>
    </>
  );
}

function Filas({ tipo, items }: { tipo: "desayuno" | "adicion"; items: ItemMenu[] }) {
  const { run, pendiente } = useAccion();
  const toast = useToast();
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const agregar = async () => {
    const p = leerPesos(precio);
    if (!nombre.trim() || p === null) {
      toast("Escribe nombre y precio");
      return;
    }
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
  const grid = "mb-1.5 grid grid-cols-[1fr_110px_44px] gap-1.5";
  return (
    <>
      {items.map((it) => (
        <div key={it.id} className={tipo === "desayuno" ? "mb-2.5 border-b border-[#f0ece2] pb-1" : undefined}>
          <div className={grid}>
            <CampoTexto valor={it.nombre} onGuardar={(n) => run(() => editarItem({ id: it.id, nombre: n }))} />
            <CampoEntero valor={it.precio} onGuardar={(p) => run(() => editarItem({ id: it.id, precio: p }))} />
            <button
              className="btn danger sm"
              aria-label={`Quitar ${it.nombre}`}
              disabled={pendiente}
              onClick={() => {
                if (confirm("¿Quitar este ítem del menú?")) run(() => quitarItem(it.id));
              }}
            >
              ✕
            </button>
          </div>
          {tipo === "desayuno" && (
            <label className="mb-1 flex min-h-9 items-center gap-2 text-sm text-mut">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={it.llevaCarne}
                disabled={pendiente}
                onChange={(e) => run(() => editarItem({ id: it.id, llevaCarne: e.target.checked }))}
              />
              Lleva carne (se elige una carne del día por cada unidad)
            </label>
          )}
        </div>
      ))}
      <div className={grid}>
        <input
          className="inp"
          placeholder="Nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          onKeyDown={alEnter}
        />
        <input
          className="inp"
          inputMode="numeric"
          placeholder="Precio"
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
          onKeyDown={alEnter}
        />
        <button className="btn sm" aria-label="Agregar" disabled={pendiente} onClick={agregar}>
          ＋
        </button>
      </div>
    </>
  );
}
