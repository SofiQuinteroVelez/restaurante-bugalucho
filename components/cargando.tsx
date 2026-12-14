import { Esqueleto } from "./ui";

/** Esqueleto mientras cargan los datos de una pantalla. */
export function Cargando() {
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        Cargando…
      </span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="card">
          <Esqueleto className="mb-3 h-5 w-2/5" />
          <Esqueleto className="mb-2 h-4 w-4/5" />
          <Esqueleto className="h-4 w-3/5" />
        </div>
      ))}
    </div>
  );
}
