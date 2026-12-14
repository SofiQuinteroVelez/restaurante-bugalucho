import type { DatosCierre } from "@/lib/datos/cierre";
import type { Pedido } from "@/lib/datos/pedidos";
import { fmt } from "@/lib/negocio/dinero";

export function TicketPedido({ p, nombre }: { p: Pedido; nombre: string }) {
  return (
    <>
      <h3>{nombre}</h3>
      <div className="r">
        <span>Pedido #{p.num}</span>
        <span>
          {p.fecha} {p.hora}
        </span>
      </div>
      {p.tipo === "domicilio" ? (
        <>
          <div className="big">DOMICILIO</div>
          <div>{p.cliente}</div>
        </>
      ) : (
        <div className="big">MESA {p.mesa}</div>
      )}
      <hr />
      {p.platos.map((x, i) => (
        <div key={x.id}>
          <div>
            <b>PLATO {i + 1}</b>
            <br />
            Sopa: {x.sopa ?? "Sin sopa"}
            <br />
            Principio: {x.principio ?? "Sin principio"}
            <br />
            Carne: {x.carneNombre ?? "—"}
            <br />
            Jugo: {x.jugo ?? "Sin jugo"}
            {x.notas && (
              <>
                <br />
                NOTA: {x.notas}
              </>
            )}
          </div>
          <hr />
        </div>
      ))}
      {p.desayunos.length > 0 && (
        <>
          <b>DESAYUNOS</b>
          {p.desayunos.map((x) => (
            <div key={x.id}>
              {x.cant} x {x.nombre}
              {x.carneNombre && <b> - {x.carneNombre}</b>}
            </div>
          ))}
          <hr />
        </>
      )}
      {p.adiciones.length > 0 && (
        <>
          <b>ADICIONES</b>
          {p.adiciones.map((x) => (
            <div key={x.id}>
              {x.cant} x {x.nombre}
            </div>
          ))}
          <hr />
        </>
      )}
      <div className="r big">
        <span>TOTAL</span>
        <span>{fmt(p.total)}</span>
      </div>
    </>
  );
}

export function TicketCierre({ d }: { d: DatosCierre }) {
  const c = d.cierre;
  const sem = d.semanalesEnCierre;
  return (
    <>
      <h3>{d.nombre}</h3>
      <div>Cierre del {d.fecha}</div>
      <hr />
      <div className="r">
        <span>Ventas efectivo</span>
        <span>{fmt(c.ef)}</span>
      </div>
      <div className="r">
        <span>Gastos diarios</span>
        <span>-{fmt(c.gD)}</span>
      </div>
      <div className="r">
        <span>Gastos semanales{sem ? "" : " (no desc.)"}</span>
        <span>
          {sem ? "-" : ""}
          {fmt(c.gS)}
        </span>
      </div>
      <hr />
      <div className="r big">
        <span>EFECTIVO</span>
        <span>{fmt(c.esperado)}</span>
      </div>
      <div className="r big">
        <span>TOTAL QR</span>
        <span>{fmt(c.qr)}</span>
      </div>
      <hr />
      <div className="r">
        <span>Total ventas</span>
        <span>{fmt(c.total)}</span>
      </div>
    </>
  );
}
