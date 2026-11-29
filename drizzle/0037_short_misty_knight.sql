ALTER TABLE "app"."gear" ADD COLUMN "redirect_gear_id" varchar(36);--> statement-breakpoint
ALTER TABLE "app"."gear" ADD CONSTRAINT "gear_redirect_gear_id_gear_id_fk" FOREIGN KEY ("redirect_gear_id") REFERENCES "app"."gear"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gear_redirect_gear_idx" ON "app"."gear" USING btree ("redirect_gear_id");