INSERT INTO "categories" ("slug", "name", "sort_order") VALUES ('crop-top', 'Crop Top', 6) ON CONFLICT ("slug") DO NOTHING;
