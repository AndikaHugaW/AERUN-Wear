ALTER TABLE "products" DROP CONSTRAINT "products_category_check";--> statement-breakpoint
UPDATE "products" SET "category" = 'shorts' WHERE "category" = 'pants' AND ("name" ILIKE '%short%' OR "slug" ILIKE '%short%');--> statement-breakpoint
UPDATE "products" SET "category" = 'long_pants' WHERE "category" = 'pants';--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_check" CHECK ("products"."category" in ('jersey', 'jacket', 'shorts', 'long_pants', 'socks'));
