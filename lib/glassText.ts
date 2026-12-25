import { objectCover } from "@/lib/objectCover";

/** Digambar dua kali ukuran CSS supaya lengkung huruf tetap halus. */
const SCALE = 2;
/** Kuat bias kaca dalam px CSS, dihitung dari rumus @ybouane/liquidglass dengan `refraction` milik kartu hero. */
const BEND = 0.8 * 30 * (2 / 3);
/** Lebar lengkungan tepi huruf, dibanding ukuran font. */
const BEVEL = 0.085;
/** Cahaya tipis di seluruh huruf supaya tetap terbaca di foto yang polos. */
const LIFT = 0.4;
/** Cahaya dari atas: sisi atas lengkungan lebih terang, sisi bawah lebih gelap. */
const TOP_LIGHT = 0.3;

/** Jarak tiap piksel di dalam huruf ke tepi terdekat, dalam piksel canvas. */
function edgeDistance(alpha: Uint8ClampedArray, width: number, height: number) {
  const distance = new Float32Array(width * height);
  for (let i = 0; i < distance.length; i++) distance[i] = alpha[i * 4 + 3] > 127 ? 1e6 : 0;
  const relax = (i: number, neighbor: number, step: number) => {
    distance[i] = Math.min(distance[i], distance[neighbor] + step);
  };
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      relax(i, i - 1, 1);
      relax(i, i - width, 1);
      relax(i, i - width - 1, Math.SQRT2);
      relax(i, i - width + 1, Math.SQRT2);
    }
  }
  for (let y = height - 2; y > 0; y--) {
    for (let x = width - 2; x > 0; x--) {
      const i = y * width + x;
      relax(i, i + 1, 1);
      relax(i, i + width, 1);
      relax(i, i + width + 1, Math.SQRT2);
      relax(i, i + width - 1, Math.SQRT2);
    }
  }
  return distance;
}

/**
 * Menggambar teks milik `label` ke `canvas` (seukuran label) sebagai kaca bening: foto di belakangnya dibiaskan di tepi huruf
 * dengan rumus yang sama seperti kaca kartu hero, tanpa blur dan tanpa garis tepi.
 */
export function drawGlassText(canvas: HTMLCanvasElement, label: HTMLElement, photo: HTMLImageElement) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context || !photo.naturalWidth) return false;

  const box = label.getBoundingClientRect();
  const frame = photo.getBoundingClientRect();
  const width = (canvas.width = Math.round(box.width * SCALE));
  const height = (canvas.height = Math.round(box.height * SCALE));

  const style = getComputedStyle(label);
  const fontSize = parseFloat(style.fontSize) * SCALE;
  context.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`;
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = context.measureText(label.innerText);
  context.fillText(label.innerText, 0, (height + ascent - descent) / 2);
  const letters = context.getImageData(0, 0, width, height).data;
  const distance = edgeDistance(letters, width, height);

  const cover = objectCover(photo, frame.width, frame.height);
  context.drawImage(
    photo,
    (frame.left - box.left + cover.x) * SCALE,
    (frame.top - box.top + cover.y) * SCALE,
    cover.w * SCALE,
    cover.h * SCALE,
  );
  const source = context.getImageData(0, 0, width, height).data;
  const output = context.createImageData(width, height);

  const bevel = fontSize * BEVEL;
  const surface = distance.map((d) => (d >= bevel ? bevel : Math.sqrt(d * (2 * bevel - d))));
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      if (!letters[i * 4 + 3]) continue;
      const slopeX = (surface[i + 1] - surface[i - 1]) / 2;
      const slopeY = (surface[i + width] - surface[i - width]) / 2;
      const fromX = Math.min(Math.max(Math.round(x + slopeX * BEND * SCALE), 0), width - 1);
      const fromY = Math.min(Math.max(Math.round(y + slopeY * BEND * SCALE), 0), height - 1);
      const from = (fromY * width + fromX) * 4;
      const facing = 1 / Math.hypot(slopeX, slopeY, 1);
      const light = LIFT + (1 - facing) ** 4 * 0.2 + slopeY * facing * TOP_LIGHT;
      for (let c = 0; c < 3; c++) output.data[i * 4 + c] = source[from + c] + (255 - source[from + c]) * light;
      output.data[i * 4 + 3] = letters[i * 4 + 3];
    }
  }
  context.putImageData(output, 0, 0);
  return true;
}
