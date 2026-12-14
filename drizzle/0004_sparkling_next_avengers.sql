CREATE TYPE "public"."tipo_pedido" AS ENUM('mesa', 'domicilio');--> statement-breakpoint
ALTER TABLE "menu_dia" ADD COLUMN "recargo_domicilio" integer DEFAULT 2000 NOT NULL;--> statement-breakpoint
ALTER TABLE "pedido" ADD COLUMN "tipo" "tipo_pedido" DEFAULT 'mesa' NOT NULL;--> statement-breakpoint
ALTER TABLE "pedido" ADD COLUMN "cliente" text;--> statement-breakpoint
ALTER TABLE "pedido_plato" ADD COLUMN "recargo_domicilio" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "menu_dia" ADD CONSTRAINT "menu_dia_recargo_domicilio" CHECK ("menu_dia"."recargo_domicilio" >= 0);