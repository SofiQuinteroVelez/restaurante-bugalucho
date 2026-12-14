CREATE TYPE "public"."estado_pedido" AS ENUM('mesa', 'pagado', 'anulado');--> statement-breakpoint
CREATE TYPE "public"."metodo_pago" AS ENUM('efectivo', 'qr');--> statement-breakpoint
CREATE TYPE "public"."tipo_gasto" AS ENUM('diario', 'semanal');--> statement-breakpoint
CREATE TYPE "public"."tipo_item" AS ENUM('desayuno', 'adicion');--> statement-breakpoint
CREATE TABLE "carne_dia" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fecha" date NOT NULL,
	"nombre" text NOT NULL,
	"inicial" integer NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "carne_dia_inicial" CHECK ("carne_dia"."inicial" >= 0)
);
--> statement-breakpoint
CREATE TABLE "config" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"nombre" text DEFAULT 'Mi Restaurante' NOT NULL,
	"semanales_en_cierre" boolean DEFAULT true NOT NULL,
	CONSTRAINT "config_una_fila" CHECK ("config"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "gasto" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fecha" date NOT NULL,
	"descripcion" text NOT NULL,
	"monto" integer NOT NULL,
	"tipo" "tipo_gasto" NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gasto_monto" CHECK ("gasto"."monto" > 0)
);
--> statement-breakpoint
CREATE TABLE "menu_dia" (
	"fecha" date PRIMARY KEY NOT NULL,
	"precio_almuerzo" integer NOT NULL,
	"sopas" text[] DEFAULT '{}'::text[] NOT NULL,
	"jugos" text[] DEFAULT '{}'::text[] NOT NULL,
	CONSTRAINT "menu_dia_precio" CHECK ("menu_dia"."precio_almuerzo" >= 0)
);
--> statement-breakpoint
CREATE TABLE "menu_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo" "tipo_item" NOT NULL,
	"nombre" text NOT NULL,
	"precio" integer NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "menu_item_precio" CHECK ("menu_item"."precio" >= 0)
);
--> statement-breakpoint
CREATE TABLE "pedido" (
	"id" uuid PRIMARY KEY NOT NULL,
	"fecha" date NOT NULL,
	"num" integer NOT NULL,
	"mesa" text NOT NULL,
	"estado" "estado_pedido" DEFAULT 'mesa' NOT NULL,
	"total" integer NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"metodo_pago" "metodo_pago",
	"recibido" integer,
	"fecha_pago" date,
	"pagado_en" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "pedido_item" (
	"id" uuid PRIMARY KEY NOT NULL,
	"pedido_id" uuid NOT NULL,
	"menu_item_id" uuid,
	"tipo" "tipo_item" NOT NULL,
	"nombre" text NOT NULL,
	"precio" integer NOT NULL,
	"cant" integer NOT NULL,
	CONSTRAINT "pedido_item_cant" CHECK ("pedido_item"."cant" > 0)
);
--> statement-breakpoint
CREATE TABLE "pedido_plato" (
	"id" uuid PRIMARY KEY NOT NULL,
	"pedido_id" uuid NOT NULL,
	"orden" integer NOT NULL,
	"sopa" text,
	"carne_dia_id" uuid,
	"carne_nombre" text,
	"jugo" text,
	"notas" text DEFAULT '' NOT NULL,
	"precio" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pedido_item" ADD CONSTRAINT "pedido_item_pedido_id_pedido_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedido"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_item" ADD CONSTRAINT "pedido_item_menu_item_id_menu_item_id_fk" FOREIGN KEY ("menu_item_id") REFERENCES "public"."menu_item"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_plato" ADD CONSTRAINT "pedido_plato_pedido_id_pedido_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedido"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedido_plato" ADD CONSTRAINT "pedido_plato_carne_dia_id_carne_dia_id_fk" FOREIGN KEY ("carne_dia_id") REFERENCES "public"."carne_dia"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "carne_dia_fecha_idx" ON "carne_dia" USING btree ("fecha");--> statement-breakpoint
CREATE INDEX "gasto_fecha_idx" ON "gasto" USING btree ("fecha");--> statement-breakpoint
CREATE UNIQUE INDEX "pedido_fecha_num_uq" ON "pedido" USING btree ("fecha","num");--> statement-breakpoint
CREATE INDEX "pedido_estado_idx" ON "pedido" USING btree ("estado");--> statement-breakpoint
CREATE INDEX "pedido_fecha_pago_idx" ON "pedido" USING btree ("fecha_pago");--> statement-breakpoint
CREATE INDEX "pedido_item_pedido_idx" ON "pedido_item" USING btree ("pedido_id");--> statement-breakpoint
CREATE INDEX "pedido_plato_pedido_idx" ON "pedido_plato" USING btree ("pedido_id");--> statement-breakpoint
CREATE INDEX "pedido_plato_carne_idx" ON "pedido_plato" USING btree ("carne_dia_id");