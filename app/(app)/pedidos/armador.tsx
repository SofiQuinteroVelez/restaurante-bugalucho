"use client";
import {
  Bike,
  ClipboardList,
  Coffee,
  Minus,
  Plus,
  Printer,
  Save,
  Soup,
  TriangleAlert,
  Utensils,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useConfirmar } from "@/components/confirmar";
import { useToast } from "@/components/toast";
import { Aviso, Boton, Campo, ErrorCampo, EstadoVacio, ICONO, TituloPagina } from "@/components/ui";
import { useAccion } from "@/components/use-accion";
import { fmt } from "@/lib/negocio/dinero";
import {
  ajustarCarnes,
  catalogoParaBorrador,
  lineasCarne,
  lineasRecargo,
  recargoItem,
  recargoPlato,
  MAX_CANT,
  precioPlato,
  totalBorrador,
  type Borrador,
  type BorradorPlato,
  type Contexto,
  type ItemCatalogo,
  type TipoPedido,
} from "@/lib/negocio/pedido";
import { disponibleParaLinea, type StockCarne } from "@/lib/negocio/stock";
import { guardarPedido } from "./actions";

type PlatoUI = BorradorPlato & { key: number };

type Props = {
  pedidoId?: string;
  ctx: Contexto;
  stock: StockCarne[]; // sin contar este mismo pedido
  inicial: Borrador;
};

const vacio = (): BorradorPlato => ({ sopa: null, principio: null, carneDiaId: null, jugo: null, notas: "" });

export function Armador({ pedidoId, ctx, stock, inicial }: Props) {
  const router = useRouter();
  const confirmar = useConfirmar();
  const toast = useToast();
  const { run, pendiente } = useAccion();
  // Errores de validación en línea: "mesa", "cliente", "vacio", "plato-<key>" y "item-<id>-<unidad>".
  const [errores, setErrores] = useState<Record<string, string>>({});
  const limpiarError = (k: string) =>
    setErrores((e) => {
      if (!(k in e)) return e;
      const resto = { ...e };
      delete resto[k];
      return resto;
    });
  const sigKey = useRef(inicial.platos.length);
  const [tipo, setTipo] = useState<TipoPedido>(inicial.tipo ?? "mesa");
  const [mesa, setMesa] = useState(inicial.mesa);
  const [cliente, setCliente] = useState(inicial.cliente ?? "");
  const [platos, setPlatos] = useState<PlatoUI[]>(() => inicial.platos.map((p, i) => ({ ...p, key: i })));
  const [items, setItems] = useState<Record<string, number>>(inicial.items);
  const [carnesItems, setCarnesItems] = useState<Record<string, (string | null)[]>>(inicial.carnesItems ?? {});

  const catalogo = catalogoParaBorrador(ctx.catalogo, ctx.anterior);
  const conCarne = catalogo.filter((c) => c.tipo === "desayuno" && c.llevaCarne);
  const borrador = (): Borrador => ({
    tipo,
    mesa: tipo === "mesa" ? mesa : "",
    cliente: tipo === "domicilio" ? cliente : undefined,
    platos: platos.map((p) => ({
      id: p.id,
      sopa: p.sopa,
      principio: p.principio ?? null,
      carneDiaId: p.carneDiaId,
      jugo: p.jugo,
      notas: p.notas,
    })),
    items: Object.fromEntries(Object.entries(items).filter(([, n]) => n > 0)),
    carnesItems: Object.fromEntries(
      conCarne.filter((c) => (items[c.id] ?? 0) > 0).map((c) => [c.id, ajustarCarnes(carnesItems[c.id], items[c.id])]),
    ),
  });
  const total = totalBorrador(borrador(), ctx);
  const recargos = lineasRecargo({
    platos: platos.map((p) => ({ recargo: recargoPlato(p, tipo, ctx) })),
    items: catalogo.map((c) => ({ recargo: recargoItem(c, tipo, ctx), cant: items[c.id] ?? 0 })),
  });
  // Carne de cada línea (platos y luego cada unidad de desayuno con carne), para descontar entre líneas.
  const carnesBorrador = lineasCarne(borrador(), catalogo);
  const inicioDesayuno: Record<string, number> = {};
  {
    let k = platos.length;
    for (const c of catalogo) {
      const n = items[c.id] ?? 0;
      if (c.llevaCarne && n > 0) {
        inicioDesayuno[c.id] = k;
        k += n;
      }
    }
  }

  const cambiarPlato = (i: number, cambios: Partial<BorradorPlato>) => {
    if ("carneDiaId" in cambios) limpiarError(`plato-${platos[i].key}`);
    setPlatos((ps) => ps.map((p, j) => (j === i ? { ...p, ...cambios } : p)));
  };

  const paso = (id: string, d: number) => {
    const n = Math.min(MAX_CANT, Math.max(0, (items[id] ?? 0) + d));
    limpiarError("vacio");
    setItems((m) => ({ ...m, [id]: n }));
    // Al bajar la cantidad se quitan los selectores de carne sobrantes.
    if (conCarne.some((c) => c.id === id)) setCarnesItems((m) => ({ ...m, [id]: ajustarCarnes(m[id], n) }));
  };

  const cambiarCarneItem = (id: string, unidad: number, carne: string | null) => {
    limpiarError(`item-${id}-${unidad}`);
    setCarnesItems((m) => {
      const arr = ajustarCarnes(m[id], items[id] ?? 0);
      arr[unidad] = carne;
      return { ...m, [id]: arr };
    });
  };

  const guardar = async (imprimir: boolean) => {
    // Revisiones rápidas en el navegador; el servidor vuelve a validar todo.
    const b = borrador();
    const e: Record<string, string> = {};
    if (tipo === "mesa" && !b.mesa.trim()) e.mesa = "Escribe la mesa";
    if (tipo === "domicilio" && !(b.cliente ?? "").trim()) e.cliente = "Escribe el cliente / dirección del domicilio";
    if (!b.platos.length && !Object.keys(b.items).length) e.vacio = "El pedido está vacío";
    if (stock.length) {
      platos.forEach((p) => {
        if (!p.carneDiaId) e[`plato-${p.key}`] = "Elige la carne";
      });
      for (const c of conCarne) {
        (b.carnesItems?.[c.id] ?? []).forEach((x, u) => {
          if (!x) e[`item-${c.id}-${u}`] = "Elige la carne";
        });
      }
    }
    setErrores(e);
    if (Object.keys(e).length) {
      // Lleva la vista al primer campo con error.
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>('[aria-invalid="true"], [data-error]');
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) el.focus({ preventScroll: true });
      });
      return;
    }

    let r = await run(() => guardarPedido({ pedidoId, confirmado: false, borrador: b }));
    if (r.ok && r.data.estado === "confirmar") {
      const excesos = r.data.excesos;
      const seguir = await confirmar({
        titulo: "No alcanza la carne",
        icono: TriangleAlert,
        mensaje: (
          <ul className="space-y-1">
            {excesos.map((x) => (
              <li key={x.nombre}>
                De <b>{x.nombre}</b> solo quedan {Math.max(0, x.quedan)}.
              </li>
            ))}
            <li className="pt-1">¿Guardar igual?</li>
          </ul>
        ),
        confirmar: "Guardar igual",
        cancelar: "Revisar pedido",
      });
      if (!seguir) return;
      r = await run(() => guardarPedido({ pedidoId, confirmado: true, borrador: b }));
    }
    if (r.ok && r.data.estado === "guardado") {
      toast("Pedido guardado", "ok");
      router.push(imprimir ? `/pedidos?imprimir=${r.data.id}` : "/pedidos");
    }
  };

  const selectOpciones = (
    id: string,
    etiqueta: string,
    sinTexto: string,
    lista: string[],
    valor: string | null,
    onCambiar: (v: string | null) => void,
  ) => (
    <Campo etiqueta={etiqueta} htmlFor={id}>
      <select id={id} className="inp" value={valor ?? ""} onChange={(e) => onCambiar(e.target.value || null)}>
        <option value="">{sinTexto}</option>
        {opciones(lista, valor).map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </Campo>
  );

  return (
    <>
      <TituloPagina icono={ClipboardList}>{pedidoId ? "Editar pedido" : "Nuevo pedido"}</TituloPagina>
      <div className="card">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de pedido">
          {(
            [
              ["mesa", "En mesa", Utensils],
              ["domicilio", "Domicilio", Bike],
            ] as const
          ).map(([v, txt, Icono]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={tipo === v}
              className={`flex min-h-13 items-center justify-center gap-2 rounded-xl border-2 font-semibold transition-colors duration-150 ${
                tipo === v ? "border-pri bg-pri-suave text-pri-hover" : "border-line bg-card text-ink2 hover:border-borde"
              }`}
              onClick={() => setTipo(v)}
            >
              <Icono size={ICONO} aria-hidden />
              {txt}
            </button>
          ))}
        </div>
        {tipo === "mesa" ? (
          <Campo etiqueta="Mesa" htmlFor="mesa" error={errores.mesa}>
            <input
              id="mesa"
              className="inp big-in"
              value={mesa}
              placeholder="Ej: 5"
              autoComplete="off"
              maxLength={40}
              aria-invalid={!!errores.mesa}
              aria-describedby={errores.mesa ? "mesa-error" : undefined}
              onChange={(e) => {
                setMesa(e.target.value);
                limpiarError("mesa");
              }}
            />
          </Campo>
        ) : (
          <>
            <Campo etiqueta="Cliente / dirección" htmlFor="cliente" error={errores.cliente}>
              <input
                id="cliente"
                className="inp big-in"
                value={cliente}
                placeholder="Ej: Juan, Calle 10 #5-20"
                autoComplete="off"
                maxLength={200}
                aria-invalid={!!errores.cliente}
                aria-describedby={errores.cliente ? "cliente-error" : undefined}
                onChange={(e) => {
                  setCliente(e.target.value);
                  limpiarError("cliente");
                }}
              />
            </Campo>
            <Aviso tono="info" icono={Bike} className="mt-3 mb-0">
              Domicilio: + {fmt(ctx.recargoDomicilio)} por cada almuerzo y cada desayuno (no aplica a adiciones).
              {recargos.map((r) => (
                <div key={r.valor} className="mt-0.5 font-semibold">
                  Recargo domicilio: {r.cant} x {fmt(r.valor)} = {fmt(r.total)}
                </div>
              ))}
            </Aviso>
          </>
        )}
      </div>

      {!stock.length && <Aviso>Cocina aún no ha registrado las carnes de hoy (pestaña Cocina).</Aviso>}

      {platos.map((p, i) => {
        const errCarne = errores[`plato-${p.key}`];
        return (
          <section key={p.key} className="card" aria-label={`Plato ${i + 1}`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-semibold">
                <Soup size={ICONO} className="text-pri" aria-hidden />
                <span>
                  Plato {i + 1} · {fmt(precioPlato(p, ctx))}
                  {recargoPlato(p, tipo, ctx) > 0 && (
                    <span className="text-sm font-normal text-mut"> + {fmt(recargoPlato(p, tipo, ctx))} domicilio</span>
                  )}
                </span>
              </h2>
              <Boton
                variante="fan"
                icono={X}
                aria-label={`Quitar plato ${i + 1}`}
                onClick={() => setPlatos((ps) => ps.filter((_, j) => j !== i))}
              >
                Quitar
              </Boton>
            </div>
            <div className="grid gap-x-3 sm:grid-cols-2">
              {selectOpciones(`sopa-${p.key}`, "Sopa", "Sin sopa", ctx.sopas, p.sopa, (v) => cambiarPlato(i, { sopa: v }))}
              {selectOpciones(`principio-${p.key}`, "Principio", "Sin principio", ctx.principios, p.principio ?? null, (v) =>
                cambiarPlato(i, { principio: v }),
              )}
              <Campo etiqueta="Carne" htmlFor={`carne-${p.key}`} error={errCarne}>
                <SelectorCarne
                  id={`carne-${p.key}`}
                  stock={stock}
                  lineas={carnesBorrador}
                  indice={i}
                  valor={p.carneDiaId}
                  invalido={!!errCarne}
                  onCambiar={(v) => cambiarPlato(i, { carneDiaId: v })}
                />
              </Campo>
              {selectOpciones(`jugo-${p.key}`, "Jugo", "Sin jugo", ctx.jugos, p.jugo, (v) => cambiarPlato(i, { jugo: v }))}
            </div>
            <Campo etiqueta="Especificaciones del plato" htmlFor={`notas-${p.key}`}>
              <input
                id={`notas-${p.key}`}
                className="inp"
                value={p.notas}
                maxLength={200}
                placeholder="Sin ensalada, arroz aparte…"
                onChange={(e) => cambiarPlato(i, { notas: e.target.value })}
              />
            </Campo>
          </section>
        );
      })}

      <Boton
        icono={Plus}
        grande
        className="mb-3 w-full border-dashed"
        onClick={() => {
          limpiarError("vacio");
          setPlatos((ps) => [...ps, { ...vacio(), key: sigKey.current++ }]);
        }}
      >
        Agregar plato del día
      </Boton>

      <ListaItems
        titulo="Desayunos"
        icono={Coffee}
        vacioMsg="Agrega desayunos en Menú"
        lista={catalogo.filter((c) => c.tipo === "desayuno")}
        items={items}
        paso={paso}
        carnes={
          stock.length
            ? (it, n) =>
                Array.from({ length: n }, (_, u) => {
                  const err = errores[`item-${it.id}-${u}`];
                  const id = `carne-${it.id}-${u}`;
                  return (
                    <div key={u} className="mb-2 grid items-center gap-x-3 gap-y-1 pl-1 sm:grid-cols-[auto_1fr]">
                      <label htmlFor={id} className="text-sm font-medium whitespace-nowrap text-ink2">
                        {it.nombre} {u + 1}
                      </label>
                      <SelectorCarne
                        id={id}
                        stock={stock}
                        lineas={carnesBorrador}
                        indice={inicioDesayuno[it.id] + u}
                        valor={carnesBorrador[inicioDesayuno[it.id] + u]}
                        invalido={!!err}
                        onCambiar={(v) => cambiarCarneItem(it.id, u, v)}
                      />
                      {err && (
                        <div className="sm:col-start-2">
                          <ErrorCampo id={`${id}-error`}>{err}</ErrorCampo>
                        </div>
                      )}
                    </div>
                  );
                })
            : undefined
        }
      />
      <ListaItems
        titulo="Adiciones"
        icono={Plus}
        vacioMsg="Agrega adiciones en Menú"
        lista={catalogo.filter((c) => c.tipo === "adicion")}
        items={items}
        paso={paso}
      />

      {errores.vacio && (
        <div data-error>
          <Aviso tono="peligro">{errores.vacio}. Agrega un plato, un desayuno o una adición.</Aviso>
        </div>
      )}

      <div className="h-36 sm:h-24" />
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(28_25_23/0.06)] backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-4xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-3 lg:px-6">
          <div className="flex flex-1 items-center gap-2">
            <span className="flex-1">
              <span className="block text-sm font-medium text-mut">Total</span>
              <span className="text-2xl font-bold tracking-tight text-acento sm:text-3xl">{fmt(total)}</span>
            </span>
            <Boton variante="fan" icono={X} disabled={pendiente} onClick={() => router.push("/pedidos")}>
              Cancelar
            </Boton>
          </div>
          <div className="grid grid-cols-[2fr_3fr] gap-2 sm:flex">
            <Boton grande icono={Save} disabled={pendiente} onClick={() => guardar(false)}>
              Guardar
            </Boton>
            <Boton variante="pri" grande icono={Printer} disabled={pendiente} onClick={() => guardar(true)}>
              Guardar e imprimir
            </Boton>
          </div>
        </div>
      </div>
    </>
  );
}

/** Opciones del menú más el valor actual si ya no está (al editar un pedido viejo). */
function opciones(lista: string[], actual: string | null): string[] {
  return actual && !lista.includes(actual) ? [...lista, actual] : lista;
}

/** Selector de carne del día con cuántas quedan; las agotadas salen deshabilitadas. */
function SelectorCarne({
  id,
  stock,
  lineas,
  indice,
  valor,
  invalido,
  onCambiar,
}: {
  id: string;
  stock: StockCarne[];
  lineas: (string | null)[];
  indice: number;
  valor: string | null;
  invalido?: boolean;
  onCambiar: (v: string | null) => void;
}) {
  return (
    <select
      id={id}
      className="inp"
      value={valor ?? ""}
      aria-invalid={invalido}
      aria-describedby={invalido ? `${id}-error` : undefined}
      onChange={(e) => onCambiar(e.target.value || null)}
    >
      <option value="">Elegir carne…</option>
      {stock.map((c) => {
        const r = disponibleParaLinea(c.quedan, c.id, lineas, indice);
        return (
          <option key={c.id} value={c.id} disabled={r <= 0 && valor !== c.id}>
            {c.nombre}
            {r > 0 ? ` (quedan ${r})` : " (agotada)"}
          </option>
        );
      })}
    </select>
  );
}

function ListaItems({
  titulo,
  icono: Icono,
  vacioMsg,
  lista,
  items,
  paso,
  carnes,
}: {
  titulo: string;
  icono: typeof Coffee;
  vacioMsg: string;
  lista: ItemCatalogo[];
  items: Record<string, number>;
  paso: (id: string, d: number) => void;
  /** Selectores de carne para los desayunos que la llevan. */
  carnes?: (it: ItemCatalogo, n: number) => React.ReactNode;
}) {
  return (
    <section className="card" aria-label={titulo}>
      <h2 className="mb-2 flex items-center gap-2 font-semibold">
        <Icono size={ICONO} className="text-pri" aria-hidden />
        {titulo}
      </h2>
      {!lista.length && <EstadoVacio icono={Icono} titulo={vacioMsg} />}
      <ul className="divide-y divide-line">
        {lista.map((r) => {
          const n = items[r.id] ?? 0;
          return (
            <li key={r.id} className="py-2">
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className={n > 0 ? "font-semibold" : ""}>{r.nombre}</span>{" "}
                  <span className="text-sm text-mut">{fmt(r.precio)}</span>
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Boton
                    icono={Minus}
                    soloIcono
                    aria-label={`Quitar un ${r.nombre}`}
                    disabled={n === 0}
                    onClick={() => paso(r.id, -1)}
                  />
                  <output aria-live="polite" aria-label={`Cantidad de ${r.nombre}`} className={`min-w-8 text-center text-lg font-bold ${n > 0 ? "text-pri" : "text-mut"}`}>
                    {n}
                  </output>
                  <Boton icono={Plus} soloIcono aria-label={`Agregar un ${r.nombre}`} onClick={() => paso(r.id, 1)} />
                </div>
              </div>
              {r.llevaCarne && n > 0 && <div className="mt-2">{carnes?.(r, n)}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
