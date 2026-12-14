ALTER TABLE "menu_dia" ADD COLUMN "principios" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "pedido_plato" ADD COLUMN "principio" text;