import type { Pedido } from "@/lib/datos/pedidos";
import { fmt } from "@/lib/negocio/dinero";
import { lineasRecargo } from "@/lib/negocio/pedido";

export function ResumenPedido({ p }: { p: Pedido }) {
  return (
    <>
      {p.platos.map((x, i) => (
        <div key={x.id} className="my-0.5 text-sm">
          <b>Plato {i + 1}:</b> {x.sopa ?? "Sin sopa"} · {x.principio ?? "Sin principio"} · {x.carneNombre ?? "—"} ·{" "}
          {x.jugo ?? "Sin jugo"}
          {x.notas && (
            <>
              <br />
              <small className="text-mut">📝 {x.notas}</small>
            </>
          )}
        </div>
      ))}
      {p.desayunos.map((x) => (
        <div key={x.id} className="my-0.5 text-sm">
          {x.cant}× {x.nombre}
          {x.carneNombre && <b> - {x.carneNombre}</b>} <small className="text-mut">(desayuno)</small>
        </div>
      ))}
      {p.adiciones.map((x) => (
        <div key={x.id} className="my-0.5 text-sm">
          + {x.cant}× {x.nombre}
        </div>
      ))}
      {lineasRecargo({ platos: p.platos, items: p.desayunos }).map((r) => (
        <div key={r.valor} className="my-0.5 text-sm">
          Recargo domicilio: {r.cant} x {fmt(r.valor)} = {fmt(r.total)}
        </div>
      ))}
    </>
  );
}
