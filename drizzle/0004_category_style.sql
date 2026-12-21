CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "product_styles" (
	"product_id" uuid NOT NULL,
	"style_id" uuid NOT NULL,
	CONSTRAINT "product_styles_product_id_style_id_pk" PRIMARY KEY("product_id","style_id")
);
--> statement-breakpoint
CREATE TABLE "styles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "styles_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "category" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "category_id" uuid;--> statement-breakpoint
INSERT INTO "categories" ("slug", "name", "sort_order") VALUES ('jersey', 'Jersey', 1), ('jaket', 'Jaket', 2), ('shorts', 'Shorts', 3), ('long-pants', 'Long Pants', 4), ('socks', 'Socks', 5);--> statement-breakpoint
INSERT INTO "styles" ("slug", "name", "sort_order") VALUES ('new-arrivals', 'New Arrivals', 1), ('sports', 'Sports', 2), ('lifestyle', 'Lifestyle', 3), ('best-seller', 'Best Seller', 4);--> statement-breakpoint
UPDATE "products" SET "category_id" = "categories"."id" FROM "categories" WHERE "categories"."slug" = CASE "products"."category" WHEN 'jacket' THEN 'jaket' WHEN 'long_pants' THEN 'long-pants' ELSE "products"."category" END;--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "category_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "product_styles" ADD CONSTRAINT "product_styles_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_styles" ADD CONSTRAINT "product_styles_style_id_styles_id_fk" FOREIGN KEY ("style_id") REFERENCES "public"."styles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_styles_style_idx" ON "product_styles" USING btree ("style_id");--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "products_category_id_idx" ON "products" USING btree ("category_id");