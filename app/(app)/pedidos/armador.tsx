"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useToast } from "@/components/toast";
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
  const toast = useToast();
  const { run, pendiente } = useAccion();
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

  const cambiarPlato = (i: number, cambios: Partial<BorradorPlato>) =>
    setPlatos((ps) => ps.map((p, j) => (j === i ? { ...p, ...cambios } : p)));

  const paso = (id: string, d: number) => {
    const n = Math.min(MAX_CANT, Math.max(0, (items[id] ?? 0) + d));
    setItems((m) => ({ ...m, [id]: n }));
    // Al bajar la cantidad se quitan los selectores de carne sobrantes.
    if (conCarne.some((c) => c.id === id)) setCarnesItems((m) => ({ ...m, [id]: ajustarCarnes(m[id], n) }));
  };

  const cambiarCarneItem = (id: string, unidad: number, carne: string | null) =>
    setCarnesItems((m) => {
      const arr = ajustarCarnes(m[id], items[id] ?? 0);
      arr[unidad] = carne;
      return { ...m, [id]: arr };
    });

  const guardar = async (imprimir: boolean) => {
    // Revisiones rápidas en el navegador; el servidor vuelve a validar todo.
    const b = borrador();
    if (tipo === "mesa" && !b.mesa.trim()) return toast("Escribe la mesa");
    if (tipo === "domicilio" && !(b.cliente ?? "").trim()) return toast("Escribe el cliente / dirección del domicilio");
    if (!b.platos.length && !Object.keys(b.items).length) return toast("El pedido está vacío");
    if (stock.length && b.platos.some((p) => !p.carneDiaId)) return toast("Falta elegir la carne en algún plato");
    if (stock.length) {
      for (const c of conCarne) {
        const k = (b.carnesItems?.[c.id] ?? []).findIndex((x) => !x);
        if (k >= 0) return toast(`Falta elegir la carne de "${c.nombre}" ${k + 1}`);
      }
    }

    let r = await run(() => guardarPedido({ pedidoId, confirmado: false, borrador: b }));
    if (r.ok && r.data.estado === "confirmar") {
      for (const e of r.data.excesos) {
        if (!confirm(`De "${e.nombre}" solo quedan ${Math.max(0, e.quedan)}. ¿Guardar igual?`)) return;
      }
      r = await run(() => guardarPedido({ pedidoId, confirmado: true, borrador: b }));
    }
    if (r.ok && r.data.estado === "guardado") {
      toast("Pedido guardado");
      router.push(imprimir ? `/pedidos?imprimir=${r.data.id}` : "/pedidos");
    }
  };

  return (
    <>
      <h2 className="my-2 text-xl font-bold">{pedidoId ? "Editar pedido" : "Nuevo pedido"}</h2>
      <div className="card">
        <div className="mb-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de pedido">
          {(
            [
              ["mesa", "En mesa"],
              ["domicilio", "Domicilio"],
            ] as const
          ).map(([v, txt]) => (
            <button
              key={v}
              role="radio"
              aria-checked={tipo === v}
              className={`rounded-[10px] border-2 p-3 font-bold ${
                tipo === v ? "border-pri bg-[#fff7ed] text-pri2" : "border-borde bg-white"
              }`}
              onClick={() => setTipo(v)}
            >
              {txt}
            </button>
          ))}
        </div>
        {tipo === "mesa" ? (
          <>
            <label className="lbl" htmlFor="mesa">
              Mesa
            </label>
            <input
              id="mesa"
              className="inp big-in"
              value={mesa}
              placeholder="Ej: 5"
              autoComplete="off"
              maxLength={40}
              onChange={(e) => setMesa(e.target.value)}
            />
          </>
        ) : (
          <>
            <label className="lbl" htmlFor="cliente">
              Cliente / dirección
            </label>
            <input
              id="cliente"
              className="inp big-in"
              value={cliente}
              placeholder="Ej: Juan, Calle 10 #5-20"
              autoComplete="off"
              maxLength={200}
              onChange={(e) => setCliente(e.target.value)}
            />
            <div className="warn mt-2 mb-0">
              Domicilio: + {fmt(ctx.recargoDomicilio)} por cada almuerzo y cada desayuno (no aplica a adiciones).
              {recargos.map((r) => (
                <div key={r.valor} className="font-bold">
                  Recargo domicilio: {r.cant} x {fmt(r.valor)} = {fmt(r.total)}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {!stock.length && <div className="warn">Cocina aún no ha registrado las carnes de hoy (pestaña Cocina).</div>}

      {platos.map((p, i) => (
        <div key={p.key} className="card">
          <div className="flex items-center justify-between">
            <b>
              Plato {i + 1} · {fmt(precioPlato(p, ctx))}
              {recargoPlato(p, tipo, ctx) > 0 && (
                <small className="font-normal text-mut"> + {fmt(recargoPlato(p, tipo, ctx))} domicilio</small>
              )}
            </b>
            <button className="btn ghost sm" onClick={() => setPlatos((ps) => ps.filter((_, j) => j !== i))}>
              Quitar
            </button>
          </div>

          <label className="lbl">Sopa</label>
          <select
            className="inp"
            value={p.sopa ?? ""}
            onChange={(e) => cambiarPlato(i, { sopa: e.target.value || null })}
          >
            <option value="">Sin sopa</option>
            {opciones(ctx.sopas, p.sopa).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <label className="lbl">Principio</label>
          <select
            className="inp"
            value={p.principio ?? ""}
            onChange={(e) => cambiarPlato(i, { principio: e.target.value || null })}
          >
            <option value="">Sin principio</option>
            {opciones(ctx.principios, p.principio ?? null).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <label className="lbl">Carne</label>
          <SelectorCarne
            stock={stock}
            lineas={carnesBorrador}
            indice={i}
            valor={p.carneDiaId}
            onCambiar={(v) => cambiarPlato(i, { carneDiaId: v })}
          />

          <label className="lbl">Jugo</label>
          <select
            className="inp"
            value={p.jugo ?? ""}
            onChange={(e) => cambiarPlato(i, { jugo: e.target.value || null })}
          >
            <option value="">Sin jugo</option>
            {opciones(ctx.jugos, p.jugo).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <label className="lbl">Especificaciones del plato</label>
          <input
            className="inp"
            value={p.notas}
            maxLength={200}
            placeholder="Sin ensalada, arroz aparte…"
            onChange={(e) => cambiarPlato(i, { notas: e.target.value })}
          />
        </div>
      ))}

      <button
        className="btn mb-2.5 w-full"
        onClick={() => setPlatos((ps) => [...ps, { ...vacio(), key: sigKey.current++ }])}
      >
        + Agregar plato del día
      </button>

      <ListaItems
        titulo="Desayunos"
        vacioMsg="Agrega desayunos en Menú"
        lista={catalogo.filter((c) => c.tipo === "desayuno")}
        items={items}
        paso={paso}
        carnes={
          stock.length
            ? (it, n) =>
                Array.from({ length: n }, (_, u) => (
                  <div key={u} className="mb-1.5 flex items-center gap-2 pl-2">
                    <label className="text-sm whitespace-nowrap text-mut">
                      {it.nombre} {u + 1}
                    </label>
                    <SelectorCarne
                      stock={stock}
                      lineas={carnesBorrador}
                      indice={inicioDesayuno[it.id] + u}
                      valor={carnesBorrador[inicioDesayuno[it.id] + u]}
                      onCambiar={(v) => cambiarCarneItem(it.id, u, v)}
                    />
                  </div>
                ))
            : undefined
        }
      />
      <ListaItems
        titulo="Adiciones"
        vacioMsg="Agrega adiciones en Menú"
        lista={catalogo.filter((c) => c.tipo === "adicion")}
        items={items}
        paso={paso}
      />

      <div className="h-5" />
      <div className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-2 border-t border-line bg-white px-3 py-2.5">
        <span className="tot flex-1">{fmt(total)}</span>
        <button className="btn ghost" disabled={pendiente} onClick={() => router.push("/pedidos")}>
          Cancelar
        </button>
        <button className="btn" disabled={pendiente} onClick={() => guardar(false)}>
          Guardar
        </button>
        <button className="btn primary" disabled={pendiente} onClick={() => guardar(true)}>
          Guardar e imprimir
        </button>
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
  stock,
  lineas,
  indice,
  valor,
  onCambiar,
}: {
  stock: StockCarne[];
  lineas: (string | null)[];
  indice: number;
  valor: string | null;
  onCambiar: (v: string | null) => void;
}) {
  return (
    <select className="inp" value={valor ?? ""} onChange={(e) => onCambiar(e.target.value || null)}>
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
  vacioMsg,
  lista,
  items,
  paso,
  carnes,
}: {
  titulo: string;
  vacioMsg: string;
  lista: ItemCatalogo[];
  items: Record<string, number>;
  paso: (id: string, d: number) => void;
  /** Selectores de carne para los desayunos que la llevan. */
  carnes?: (it: ItemCatalogo, n: number) => React.ReactNode;
}) {
  return (
    <div className="card">
      <h3 className="font-bold">{titulo}</h3>
      {!lista.length && <small>{vacioMsg}</small>}
      {lista.map((r) => {
        const n = items[r.id] ?? 0;
        return (
          <div key={r.id} className="border-b border-[#f0ece2]">
            <div className="flex items-center justify-between py-1.5">
              <span>
                {r.nombre} <small className="text-mut">{fmt(r.precio)}</small>
              </span>
              <div className="flex items-center gap-3">
                <button
                  aria-label={`Quitar un ${r.nombre}`}
                  className="h-11 w-11 rounded-[10px] border border-borde bg-white text-xl"
                  onClick={() => paso(r.id, -1)}
                >
                  −
                </button>
                <b className="min-w-[22px] text-center">{n}</b>
                <button
                  aria-label={`Agregar un ${r.nombre}`}
                  className="h-11 w-11 rounded-[10px] border border-borde bg-white text-xl"
                  onClick={() => paso(r.id, 1)}
                >
                  +
                </button>
              </div>
            </div>
            {r.llevaCarne && n > 0 && carnes?.(r, n)}
          </div>
        );
      })}
    </div>
  );
}
