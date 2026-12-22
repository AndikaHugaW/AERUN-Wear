ALTER TABLE "products" ADD COLUMN "name_en" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "description_en" text;--> statement-breakpoint
-- Nama lama (Inggris) pindah ke name_en; hanya baris yang namanya belum diubah di admin.
UPDATE "products" SET "name_en" = v.name_en, "name" = v.name_id
FROM (VALUES
  ('1', 'White / Vector-X Shell / Jacket', 'Putih / Vector-X Shell / Jaket'),
  ('2', 'White / AeroBlaze / Long Sleeve Jersey', 'Putih / AeroBlaze / Jersey Lengan Panjang'),
  ('3', 'Black and White / Nitro-Flame / Hooded Jacket', 'Hitam Putih / Nitro-Flame / Jaket Bertudung'),
  ('4', 'Black / AeroNoir / Cropped Long Sleeve', 'Hitam / AeroNoir / Atasan Cropped Lengan Panjang'),
  ('5', 'White / AeroBlanc / Cropped Long Sleeve', 'Putih / AeroBlanc / Atasan Cropped Lengan Panjang'),
  ('velocity-race-jersey', 'Velocity Race Jersey', 'Jersey Lomba Velocity'),
  ('tempo-training-jersey', 'Tempo Training Jersey', 'Jersey Latihan Tempo'),
  ('storm-packable-rain-jacket', 'Storm Packable Rain Jacket', 'Jaket Hujan Lipat Storm'),
  ('night-run-reflective-jacket', 'Night Run Reflective Jacket', 'Jaket Reflektif Night Run'),
  ('street-track-jacket', 'Street Track Jacket', 'Jaket Track Street'),
  ('thermal-hooded-running-jacket', 'Thermal Hooded Running Jacket', 'Jaket Lari Thermal Bertudung'),
  ('split-race-shorts', 'Split Race Shorts', 'Celana Pendek Lomba Split'),
  ('2-in-1-trail-shorts', '2-in-1 Trail Shorts', 'Celana Pendek Trail 2-in-1'),
  ('run-shorts-women', 'Run Shorts', 'Celana Pendek Lari'),
  ('tempo-running-tights', 'Tempo Running Tights', 'Legging Lari Tempo'),
  ('street-jogger-pants', 'Street Jogger Pants', 'Celana Jogger Street'),
  ('crew-running-socks', 'Crew Running Socks', 'Kaos Kaki Lari Crew'),
  ('no-show-race-socks', 'No-Show Race Socks', 'Kaos Kaki Lomba No-Show'),
  ('compression-socks', 'Compression Socks', 'Kaos Kaki Kompresi'),
  ('trail-wool-socks', 'Trail Wool Socks', 'Kaos Kaki Wol Trail')
) AS v(slug, name_en, name_id)
WHERE "products"."slug" = v.slug AND regexp_replace("products"."name", '\s+', ' ', 'g') = v.name_en;--> statement-breakpoint
UPDATE "products" SET "description_en" = $$A lightweight running jacket with a streetwear feel and graphics that flow from the shoulders down to the waist. The white base is paired with light gray panels and bold crimson pink accents. A stand collar and full zip make it practical to wear, while the elastic cuffs and waist drawcord keep the jacket in place as you move. Ready for morning runs and your everyday style.

Design: dynamic graphic panels on the body and both sleeves
Colors: white, light gray, crimson pink
Logo: AERUN™ lettering on the chest, runner icon, and "H" emblem
Collar: stand collar
Closure: full front zip
Sleeves: long, with elastic cuffs
Waist: elastic band with a drawcord and stoppers on both sides
Best for: running, light workouts, and casual wear$$ WHERE "slug" = '1';--> statement-breakpoint
UPDATE "products" SET "description_en" = $$AeroBlaze is made for runners who want to stand out every kilometer. Red and black flame graphics spread from the collar, along the body, and down to the ends of the sleeves, contrasting with a clean white base. Breathable mesh helps air circulate, while the loose cut gives you room to move from warm-up to the finish line.

Running features

Breathable mesh: helps air flow as your body heats up.
Loose cut: your arms swing more freely and the fabric does not cling.
Long sleeves: cover your arms from direct sun on morning or midday runs.
Crew neck: simple, with no zipper, and does not get in the way of your neck.
Open sleeve ends: no pressure on your wrists, and comfortable with a running watch.
Contrasting colors: the white base and red accents make you easy to spot on the track or at running events.

Product details

Colors: white, red, black
Pattern: textured flame graphics on the body and both sleeves
Logo: runner icon and AERUN lettering on the chest
Best for: easy runs, long runs, fun runs, the gym, and casual wear$$ WHERE "slug" = '2';--> statement-breakpoint
UPDATE "products" SET "description_en" = $$A running windbreaker with neon pink flame graphics that spread from the shoulders down the sleeves. The black ripstop-textured base is paired with light gray panels on both sides for a sharp, sporty silhouette. The hood and waist adjust with drawcords, while two zip pockets hold small items as you move. Wear it for morning runs, warm-ups, or to complete your everyday streetwear look.

Key features

Drawcord hood: tighten the opening when the wind picks up.
Full zip: easy to put on, take off, and open as your body heats up.
Two zip pockets: for keys, cards, or other small items.
Drawcord waist with stoppers: easily adjust the fit on both sides.
Loose cut: move freely and layer it easily over a jersey.

Product details

Colors: black, neon pink, light gray
Material: ripstop-textured fabric
Graphics: flame motif on the shoulders and both sleeves
Logo: "H" emblem and runner icon on the chest, AERUN lettering on both lower sides
Best for: running, outdoor workouts, and casual wear
Ordering: pre-order$$ WHERE "slug" = '3';--> statement-breakpoint
UPDATE "products" SET "description_en" = $$AeroNoir takes sporty style to its cleanest form. A loose cropped cut meets a mock neck collar and voluminous sleeves, creating a modern silhouette without excess graphics. Black from collar to cuffs makes it easy to pair with leggings, running pants, or cargos, from warm-up sessions to hanging out afterwards.

Key features

Loose cropped cut: move freely and pair it perfectly with high-waisted bottoms.
Mock neck collar: covers the neck with a neat look and no zipper.
Voluminous sleeves: the panel cut gives a distinctive shape and room to move at the shoulders and elbows.
Ribbed cuffs: keep the sleeve ends in place and easy to roll up.
Minimalist design: a small light-colored logo on plain black.

Product details

Color: black
Material: fine-textured knit fabric
Cut: cropped, loose, drop shoulder
Logo: runner icon and AERUN lettering on the chest
Best for: warm-ups, easy runs, the gym, and casual wear$$ WHERE "slug" = '4';--> statement-breakpoint
UPDATE "products" SET "description_en" = $$AeroBlanc brings AERUN's signature cropped silhouette in fresh white. The panel seams on the shoulders and sleeves stand out more against the light color, adding character without the need for heavy graphics. The mock neck collar and voluminous sleeves keep the look bold, whether paired with contrasting black bottoms or an all-white outfit.

Key features

Loose cropped cut: move freely and match it with high-waisted bottoms.
Mock neck collar: covers the neck with a neat look and no zipper.
Voluminous sleeves: the panel cut gives room to move at the shoulders and elbows.
Ribbed cuffs: keep the sleeve ends in place and easy to roll up.
Minimalist design: a small black logo that contrasts with plain white.

Product details

Color: white
Material: fine-textured knit fabric
Cut: cropped, loose, drop shoulder
Logo: runner icon and AERUN lettering on the chest
Best for: warm-ups, easy runs, the gym, and casual wear
Care: wash separately from colored clothes and do not use bleach$$ WHERE "slug" = '5';
