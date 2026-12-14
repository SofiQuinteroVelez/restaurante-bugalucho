import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// Todo el dinero se guarda como entero en pesos colombianos (sin decimales).
// Las fechas (date) son el día calendario en America/Bogota.

export const tipoItem = pgEnum("tipo_item", ["desayuno", "adicion"]);
export const estadoPedido = pgEnum("estado_pedido", ["mesa", "pagado", "anulado"]);
export const metodoPago = pgEnum("metodo_pago", ["efectivo", "qr"]);
export const tipoGasto = pgEnum("tipo_gasto", ["diario", "semanal"]);
export const tipoPedido = pgEnum("tipo_pedido", ["mesa", "domicilio"]);

/** Configuración general: una sola fila con id = 1. */
export const config = pgTable(
  "config",
  {
    id: integer("id").primaryKey().default(1),
    nombre: text("nombre").notNull().default("Mi Restaurante"),
    semanalesEnCierre: boolean("semanales_en_cierre").notNull().default(true),
  },
  (t) => [check("config_una_fila", sql`${t.id} = 1`)],
);

/** Desayunos y adiciones fijos. Al quitarlos se marcan inactivos (no se borran). */
export const menuItem = pgTable(
  "menu_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tipo: tipoItem("tipo").notNull(),
    nombre: text("nombre").notNull(),
    precio: integer("precio").notNull(),
    orden: integer("orden").notNull().default(0),
    activo: boolean("activo").notNull().default(true),
    llevaCarne: boolean("lleva_carne").notNull().default(false), // solo desayunos: pide elegir carne por unidad
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("menu_item_precio", sql`${t.precio} >= 0`)],
);

/** Menú del día: sopas, jugos y precio del almuerzo. */
export const menuDia = pgTable(
  "menu_dia",
  {
    fecha: date("fecha", { mode: "string" }).primaryKey(),
    precioAlmuerzo: integer("precio_almuerzo").notNull(), // plato con sopa
    precioSinSopa: integer("precio_sin_sopa").notNull().default(16000), // plato "Sin sopa"
    recargoDomicilio: integer("recargo_domicilio").notNull().default(2000), // por almuerzo, en domicilios
    sopas: text("sopas").array().notNull().default(sql`'{}'::text[]`),
    jugos: text("jugos").array().notNull().default(sql`'{}'::text[]`),
    principios: text("principios").array().notNull().default(sql`'{}'::text[]`),
  },
  (t) => [
    check("menu_dia_precio", sql`${t.precioAlmuerzo} >= 0`),
    check("menu_dia_precio_sin_sopa", sql`${t.precioSinSopa} >= 0`),
    check("menu_dia_recargo_domicilio", sql`${t.recargoDomicilio} >= 0`),
  ],
);

/** Carnes del día con su cantidad inicial. Lo que queda se calcula desde los pedidos. */
export const carneDia = pgTable(
  "carne_dia",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fecha: date("fecha", { mode: "string" }).notNull(),
    nombre: text("nombre").notNull(),
    inicial: integer("inicial").notNull(),
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("carne_dia_fecha_idx").on(t.fecha), check("carne_dia_inicial", sql`${t.inicial} >= 0`)],
);

export const pedido = pgTable(
  "pedido",
  {
    id: uuid("id").primaryKey(),
    fecha: date("fecha", { mode: "string" }).notNull(),
    num: integer("num").notNull(),
    tipo: tipoPedido("tipo").notNull().default("mesa"),
    mesa: text("mesa").notNull(), // vacío en domicilios
    cliente: text("cliente"), // cliente / dirección (solo domicilios)
    estado: estadoPedido("estado").notNull().default("mesa"),
    total: integer("total").notNull(),
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
    metodoPago: metodoPago("metodo_pago"),
    recibido: integer("recibido"),
    fechaPago: date("fecha_pago", { mode: "string" }),
    pagadoEn: timestamp("pagado_en", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("pedido_fecha_num_uq").on(t.fecha, t.num),
    index("pedido_estado_idx").on(t.estado),
    index("pedido_fecha_pago_idx").on(t.fechaPago),
  ],
);

export const pedidoPlato = pgTable(
  "pedido_plato",
  {
    id: uuid("id").primaryKey(),
    pedidoId: uuid("pedido_id")
      .notNull()
      .references(() => pedido.id, { onDelete: "cascade" }),
    orden: integer("orden").notNull(),
    sopa: text("sopa"), // null = Sin sopa
    principio: text("principio"), // null = Sin principio
    carneDiaId: uuid("carne_dia_id").references(() => carneDia.id, { onDelete: "set null" }),
    carneNombre: text("carne_nombre"), // copia del nombre para el ticket
    jugo: text("jugo"), // null = Sin jugo
    notas: text("notas").notNull().default(""),
    precio: integer("precio").notNull(), // precio del almuerzo al momento de pedirlo
    recargoDomicilio: integer("recargo_domicilio").notNull().default(0), // recargo aplicado (0 si es en mesa)
  },
  (t) => [index("pedido_plato_pedido_idx").on(t.pedidoId), index("pedido_plato_carne_idx").on(t.carneDiaId)],
);

export const pedidoItem = pgTable(
  "pedido_item",
  {
    id: uuid("id").primaryKey(),
    pedidoId: uuid("pedido_id")
      .notNull()
      .references(() => pedido.id, { onDelete: "cascade" }),
    menuItemId: uuid("menu_item_id").references(() => menuItem.id, { onDelete: "set null" }),
    tipo: tipoItem("tipo").notNull(),
    nombre: text("nombre").notNull(),
    precio: integer("precio").notNull(),
    cant: integer("cant").notNull(),
    recargoDomicilio: integer("recargo_domicilio").notNull().default(0), // recargo por unidad (solo desayunos en domicilio)
    orden: integer("orden").notNull().default(0), // orden de las líneas en el pedido y el ticket
    // Desayuno con carne: una línea por unidad (cant = 1) con su carne, igual que en pedido_plato.
    carneDiaId: uuid("carne_dia_id").references(() => carneDia.id, { onDelete: "set null" }),
    carneNombre: text("carne_nombre"), // copia del nombre para el ticket
  },
  (t) => [
    index("pedido_item_pedido_idx").on(t.pedidoId),
    index("pedido_item_carne_idx").on(t.carneDiaId),
    check("pedido_item_cant", sql`${t.cant} > 0`),
  ],
);

export const gasto = pgTable(
  "gasto",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fecha: date("fecha", { mode: "string" }).notNull(),
    descripcion: text("descripcion").notNull(),
    monto: integer("monto").notNull(),
    tipo: tipoGasto("tipo").notNull(),
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("gasto_fecha_idx").on(t.fecha), check("gasto_monto", sql`${t.monto} > 0`)],
);
