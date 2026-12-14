import { Bike, Coffee, MessageSquareText, Plus, Soup } from "lucide-react";
import type { Pedido } from "@/lib/datos/pedidos";
import { fmt } from "@/lib/negocio/dinero";
import { lineasRecargo } from "@/lib/negocio/pedido";

const ic = "mt-0.5 shrink-0 text-mut";

export function ResumenPedido({ p }: { p: Pedido }) {
  return (
    <ul className="space-y-1.5 text-[15px]">
      {p.platos.map((x, i) => (
        <li key={x.id} className="flex gap-2">
          <Soup size={16} className={ic} aria-hidden />
          <div className="min-w-0">
            <span className="font-semibold">Plato {i + 1}:</span> {x.sopa ?? "Sin sopa"} · {x.principio ?? "Sin principio"}{" "}
            · {x.carneNombre ?? "—"} · {x.jugo ?? "Sin jugo"}
            {x.notas && (
              <span className="mt-0.5 flex items-start gap-1.5 text-sm text-mut">
                <MessageSquareText size={14} className="mt-0.5 shrink-0" aria-label="Nota" />
                {x.notas}
              </span>
            )}
          </div>
        </li>
      ))}
      {p.desayunos.map((x) => (
        <li key={x.id} className="flex gap-2">
          <Coffee size={16} className={ic} aria-hidden />
          <span>
            {x.cant}× {x.nombre}
            {x.carneNombre && <b> - {x.carneNombre}</b>} <span className="text-sm text-mut">(desayuno)</span>
          </span>
        </li>
      ))}
      {p.adiciones.map((x) => (
        <li key={x.id} className="flex gap-2">
          <Plus size={16} className={ic} aria-hidden />
          <span>
            {x.cant}× {x.nombre}
          </span>
        </li>
      ))}
      {lineasRecargo({ platos: p.platos, items: p.desayunos }).map((r) => (
        <li key={r.valor} className="flex gap-2 text-amb">
          <Bike size={16} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            Recargo domicilio: {r.cant} x {fmt(r.valor)} = {fmt(r.total)}
          </span>
        </li>
      ))}
    </ul>
  );
}
