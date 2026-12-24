const FEATURES = /^(fitur( (utama|unggulan|untuk lari))?|((key|running) )?features)$/i;
const DETAILS = /^(detail produk|product details)$/i;
const MATERIALS = /^(bahan|materials?)$/i;

/**
 * Memecah deskripsi produk di baris judul "Fitur utama" dan "Detail produk" (ID dan EN, dengan atau tanpa titik dua).
 * Tanpa baris judul, seluruh teks menjadi `intro`.
 */
export function splitDescription(text: string) {
  const intro: string[] = [];
  const features: string[] = [];
  const details: string[] = [];
  let current = intro;

  for (const line of text.split("\n")) {
    const heading = line.trim().replace(/:+$/, "");
    if (FEATURES.test(heading)) current = features;
    else if (DETAILS.test(heading)) current = details;
    else {
      // "Bahan" tidak punya bagian sendiri, jadi judulnya ikut tampil di Detail Produk.
      if (MATERIALS.test(heading)) current = details;
      current.push(line.trim());
    }
  }

  return {
    intro: intro.join("\n").trim(),
    features: features.filter(Boolean),
    details: details.filter(Boolean),
  };
}
