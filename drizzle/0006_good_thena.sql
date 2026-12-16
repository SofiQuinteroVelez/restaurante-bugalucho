CREATE TYPE "public"."estado_registro" AS ENUM('activo', 'anulado');--> statement-breakpoint
CREATE TYPE "public"."tipo_persona" AS ENUM('trabajador', 'tiquetera', 'fiado');--> statement-breakpoint
CREATE TABLE "almuerzo_cuenta" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid NOT NULL,
	"tiquetera_id" uuid,
	"tipo" "tipo_persona" NOT NULL,
	"fecha" date NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"sopa" text,
	"principio" text,
	"carne_dia_id" uuid,
	"carne_nombre" text,
	"jugo" text,
	"notas" text DEFAULT '' NOT NULL,
	"precio" integer NOT NULL,
	"precio_referencia" integer NOT NULL,
	"cantidad" integer DEFAULT 1 NOT NULL,
	"estado" "estado_registro" DEFAULT 'activo' NOT NULL,
	"anulado_en" timestamp with time zone,
	CONSTRAINT "almuerzo_cuenta_cantidad" CHECK ("almuerzo_cuenta"."cantidad" > 0),
	CONSTRAINT "almuerzo_cuenta_precio" CHECK ("almuerzo_cuenta"."precio" >= 0 and "almuerzo_cuenta"."precio_referencia" >= 0),
	CONSTRAINT "almuerzo_cuenta_tiquetera" CHECK (("almuerzo_cuenta"."tipo" = 'tiquetera') = ("almuerzo_cuenta"."tiquetera_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "pago_cuenta" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid NOT NULL,
	"fecha" date NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"monto" integer NOT NULL,
	"metodo_pago" "metodo_pago" NOT NULL,
	"nota" text DEFAULT '' NOT NULL,
	"estado" "estado_registro" DEFAULT 'activo' NOT NULL,
	"anulado_en" timestamp with time zone,
	CONSTRAINT "pago_cuenta_monto" CHECK ("pago_cuenta"."monto" > 0)
);
--> statement-breakpoint
CREATE TABLE "persona" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"tipo" "tipo_persona" NOT NULL,
	"activa" boolean DEFAULT true NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tiquetera" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid NOT NULL,
	"cantidad" integer NOT NULL,
	"precio" integer NOT NULL,
	"metodo_pago" "metodo_pago" NOT NULL,
	"fecha" date NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"estado" "estado_registro" DEFAULT 'activo' NOT NULL,
	"anulado_en" timestamp with time zone,
	CONSTRAINT "tiquetera_cantidad" CHECK ("tiquetera"."cantidad" > 0),
	CONSTRAINT "tiquetera_precio" CHECK ("tiquetera"."precio" >= 0)
);
--> statement-breakpoint
ALTER TABLE "config" ADD COLUMN "tiquetera_cantidad" integer DEFAULT 10 NOT NULL;--> statement-breakpoint
ALTER TABLE "config" ADD COLUMN "tiquetera_precio" integer DEFAULT 160000 NOT NULL;--> statement-breakpoint
ALTER TABLE "almuerzo_cuenta" ADD CONSTRAINT "almuerzo_cuenta_persona_id_persona_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."persona"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "almuerzo_cuenta" ADD CONSTRAINT "almuerzo_cuenta_tiquetera_id_tiquetera_id_fk" FOREIGN KEY ("tiquetera_id") REFERENCES "public"."tiquetera"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "almuerzo_cuenta" ADD CONSTRAINT "almuerzo_cuenta_carne_dia_id_carne_dia_id_fk" FOREIGN KEY ("carne_dia_id") REFERENCES "public"."carne_dia"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pago_cuenta" ADD CONSTRAINT "pago_cuenta_persona_id_persona_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."persona"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tiquetera" ADD CONSTRAINT "tiquetera_persona_id_persona_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."persona"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "almuerzo_cuenta_persona_idx" ON "almuerzo_cuenta" USING btree ("persona_id");--> statement-breakpoint
CREATE INDEX "almuerzo_cuenta_fecha_idx" ON "almuerzo_cuenta" USING btree ("fecha");--> statement-breakpoint
CREATE INDEX "almuerzo_cuenta_carne_idx" ON "almuerzo_cuenta" USING btree ("carne_dia_id");--> statement-breakpoint
CREATE INDEX "almuerzo_cuenta_tiquetera_idx" ON "almuerzo_cuenta" USING btree ("tiquetera_id");--> statement-breakpoint
CREATE INDEX "pago_cuenta_persona_idx" ON "pago_cuenta" USING btree ("persona_id");--> statement-breakpoint
CREATE INDEX "pago_cuenta_fecha_idx" ON "pago_cuenta" USING btree ("fecha");--> statement-breakpoint
CREATE UNIQUE INDEX "persona_nombre_uq" ON "persona" USING btree (lower("nombre"));--> statement-breakpoint
CREATE INDEX "tiquetera_persona_idx" ON "tiquetera" USING btree ("persona_id");--> statement-breakpoint
CREATE INDEX "tiquetera_fecha_idx" ON "tiquetera" USING btree ("fecha");--> statement-breakpoint
ALTER TABLE "config" ADD CONSTRAINT "config_tiquetera_cantidad" CHECK ("config"."tiquetera_cantidad" > 0);--> statement-breakpoint
ALTER TABLE "config" ADD CONSTRAINT "config_tiquetera_precio" CHECK ("config"."tiquetera_precio" >= 0);