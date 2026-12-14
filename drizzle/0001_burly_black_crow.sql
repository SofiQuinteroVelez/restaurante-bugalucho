ALTER TABLE "menu_item" ADD COLUMN "lleva_carne" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "pedido_item" ADD COLUMN "orden" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "pedido_item" ADD COLUMN "carne_dia_id" uuid;--> statement-breakpoint
ALTER TABLE "pedido_item" ADD COLUMN "carne_nombre" text;--> statement-breakpoint
ALTER TABLE "pedido_item" ADD CONSTRAINT "pedido_item_carne_dia_id_carne_dia_id_fk" FOREIGN KEY ("carne_dia_id") REFERENCES "public"."carne_dia"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pedido_item_carne_idx" ON "pedido_item" USING btree ("carne_dia_id");