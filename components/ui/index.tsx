// Componentes base de la interfaz. Sin estado: sirven en componentes de servidor y de cliente.
import type { LucideIcon } from "lucide-react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";

/** Tamaño de los iconos en botones y menús (en la navegación se usa 24). */
export const ICONO = 20;

type Variante = "pri" | "sec" | "pel" | "fan" | "ok";

function clasesBoton(variante: Variante, grande?: boolean, soloIcono?: boolean, extra?: string) {
  return ["btn", variante !== "sec" && `btn-${variante}`, grande && "btn-lg", soloIcono && "btn-icono", extra]
    .filter(Boolean)
    .join(" ");
}

type PropsBoton = {
  variante?: Variante;
  grande?: boolean;
  icono?: LucideIcon;
  /** Botón solo con icono: exige `aria-label`. */
  soloIcono?: boolean;
};

export function Boton({
  variante = "sec",
  grande,
  icono: Icono,
  soloIcono,
  className,
  children,
  type = "button",
  ...props
}: PropsBoton & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={clasesBoton(variante, grande, soloIcono, className)} {...props}>
      {Icono && <Icono size={ICONO} className="shrink-0" aria-hidden />}
      {children}
    </button>
  );
}

export function BotonLink({
  variante = "sec",
  grande,
  icono: Icono,
  soloIcono,
  className,
  children,
  ...props
}: PropsBoton & ComponentProps<typeof Link>) {
  return (
    <Link className={clasesBoton(variante, grande, soloIcono, className)} {...props}>
      {Icono && <Icono size={ICONO} className="shrink-0" aria-hidden />}
      {children}
    </Link>
  );
}

export function Tarjeta({ className = "", children, ...props }: ComponentProps<"div">) {
  return (
    <div className={`card ${className}`} {...props}>
      {children}
    </div>
  );
}

/** Título de pantalla con icono y acciones a la derecha. */
export function TituloPagina({ icono: Icono, children, acciones }: { icono?: LucideIcon; children: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
        {Icono && <Icono size={26} className="shrink-0 text-pri" aria-hidden />}
        {children}
      </h1>
      {acciones}
    </div>
  );
}

/** Subtítulo de sección dentro de una pantalla. */
export function TituloSeccion({ icono: Icono, children, className = "" }: { icono?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <h2 className={`mb-3 flex items-center gap-2 text-lg font-semibold ${className}`}>
      {Icono && <Icono size={ICONO} className="shrink-0 text-mut" aria-hidden />}
      {children}
    </h2>
  );
}

const TONOS_ETIQUETA = {
  neutro: "bg-suave text-ink2",
  domicilio: "bg-amb-suave text-amb",
  qr: "bg-qr-suave text-qr",
  efectivo: "bg-ok-suave text-ok",
  pri: "bg-pri-suave text-pri-hover",
} as const;

export function Etiqueta({
  tono = "neutro",
  icono: Icono,
  children,
}: {
  tono?: keyof typeof TONOS_ETIQUETA;
  icono?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 align-middle text-xs font-semibold ${TONOS_ETIQUETA[tono]}`}
    >
      {Icono && <Icono size={14} aria-hidden />}
      {children}
    </span>
  );
}

const TONOS_AVISO = {
  alerta: { clase: "border-[#f5d98b] bg-amb-suave text-ink", icono: TriangleAlert, color: "text-amb" },
  info: { clase: "border-[#bfdbfe] bg-qr-suave text-ink", icono: Info, color: "text-qr" },
  peligro: { clase: "border-[#fecaca] bg-red-suave text-ink", icono: CircleAlert, color: "text-red" },
  ok: { clase: "border-[#bbf7d0] bg-ok-suave text-ink", icono: CircleCheck, color: "text-ok" },
} as const;

export function Aviso({
  tono = "alerta",
  icono,
  children,
  className = "",
}: {
  tono?: keyof typeof TONOS_AVISO;
  icono?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  const t = TONOS_AVISO[tono];
  const Icono = icono ?? t.icono;
  return (
    <div className={`mb-3 flex gap-2.5 rounded-xl border p-3 text-sm ${t.clase} ${className}`}>
      <Icono size={ICONO} className={`mt-px shrink-0 ${t.color}`} aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Etiqueta + campo + ayuda o error en línea. El campo debe llevar `id={htmlFor}`. */
export function Campo({
  etiqueta,
  htmlFor,
  error,
  ayuda,
  children,
  className = "",
}: {
  etiqueta: ReactNode;
  htmlFor?: string;
  error?: string | null;
  ayuda?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="lbl" htmlFor={htmlFor}>
        {etiqueta}
      </label>
      {children}
      {error ? <ErrorCampo id={htmlFor ? `${htmlFor}-error` : undefined}>{error}</ErrorCampo> : ayuda && <p className="mt-1.5 text-sm text-mut">{ayuda}</p>}
    </div>
  );
}

export function ErrorCampo({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-red">
      <CircleAlert size={16} aria-hidden />
      {children}
    </p>
  );
}

const TONOS_CIFRA = {
  neutro: { caja: "border-line bg-card", valor: "text-ink", icono: "text-mut" },
  ok: { caja: "border-[#bbf7d0] bg-ok-suave", valor: "text-ok", icono: "text-ok" },
  qr: { caja: "border-[#bfdbfe] bg-qr-suave", valor: "text-qr", icono: "text-qr" },
  pri: { caja: "border-[#99f6e4] bg-pri-suave", valor: "text-pri-hover", icono: "text-pri" },
  peligro: { caja: "border-[#fecaca] bg-red-suave", valor: "text-red", icono: "text-red" },
} as const;

/** Cifra destacada: etiqueta arriba y número grande. */
export function Cifra({
  etiqueta,
  valor,
  icono: Icono,
  tono = "neutro",
  grande,
}: {
  etiqueta: ReactNode;
  valor: ReactNode;
  icono?: LucideIcon;
  tono?: keyof typeof TONOS_CIFRA;
  grande?: boolean;
}) {
  const t = TONOS_CIFRA[tono];
  return (
    <div className={`rounded-[var(--radius-card)] border p-4 ${t.caja}`}>
      <div className="flex items-center gap-2 text-sm font-medium text-ink2">
        {Icono && <Icono size={ICONO} className={t.icono} aria-hidden />}
        <span>{etiqueta}</span>
      </div>
      <div className={`mt-1 font-bold tracking-tight ${grande ? "text-4xl" : "text-2xl"} ${t.valor}`}>{valor}</div>
    </div>
  );
}

const TONOS_BARRA = { grn: "bg-ok", amb: "bg-acento", red: "bg-red" } as const;

export function BarraProgreso({ valor, tono, etiqueta }: { valor: number; tono: keyof typeof TONOS_BARRA; etiqueta: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, valor)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-2.5 overflow-hidden rounded-full bg-suave"
    >
      <div className={`h-full rounded-full transition-[width] duration-200 ${TONOS_BARRA[tono]}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EstadoVacio({ icono: Icono, titulo, children }: { icono: LucideIcon; titulo: string; children?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line px-4 py-8 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-suave text-mut">
        <Icono size={24} aria-hidden />
      </span>
      <p className="font-semibold">{titulo}</p>
      {children && <div className="mt-1 text-sm text-mut">{children}</div>}
    </div>
  );
}

export function Esqueleto({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-suave ${className}`} aria-hidden />;
}
