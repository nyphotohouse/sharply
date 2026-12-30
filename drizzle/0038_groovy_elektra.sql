CREATE TABLE "app"."ownership_copies" (
	"id" varchar(36) PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"gear_id" varchar(36) NOT NULL,
	"colorway_id" varchar(36),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."ownership_copies" ADD CONSTRAINT "ownership_copies_colorway_id_gear_colorways_id_fk" FOREIGN KEY ("colorway_id") REFERENCES "app"."gear_colorways"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."ownership_copies" ADD CONSTRAINT "ownership_copies_ownership_fk" FOREIGN KEY ("user_id","gear_id") REFERENCES "app"."ownerships"("user_id","gear_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ownership_copies_user_gear_idx" ON "app"."ownership_copies" USING btree ("user_id","gear_id");--> statement-breakpoint
CREATE INDEX "ownership_copies_colorway_idx" ON "app"."ownership_copies" USING btree ("colorway_id");