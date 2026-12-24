const DURATION_MS = 1200;
const CELL_PX = 40;
/** Bagian durasi yang dipakai satu kotak untuk memudar; makin besar makin halus. */
const FADE = 0.4;

/**
 * Menggambar `image` memenuhi canvas (mengikuti object-cover dan object-position-nya), lalu melarutkannya per kotak dari kiri ke kanan
 * sampai canvas transparan, kemudian memanggil `onDone`. Tidak melakukan apa-apa jika pengunjung meminta gerak minimal.
 */
export function pixelDissolve(canvas: HTMLCanvasElement, image: HTMLImageElement, onDone: () => void) {
  const context = canvas.getContext("2d");
  if (!context || !image.naturalWidth || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  canvas.width = canvas.clientWidth * window.devicePixelRatio;
  canvas.height = canvas.clientHeight * window.devicePixelRatio;
  // Jangan "high": foto yang lebih kecil dari layar lalu diperbesar dengan filter berat yang membuat GPU macet.
  context.imageSmoothingQuality = "medium";
  const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  const [focusX, focusY] = getComputedStyle(image).objectPosition.split(" ").map((value) => parseFloat(value) / 100);

  // Mask kecil: satu piksel = satu kotak, diperbesar tanpa dihaluskan.
  const cell = CELL_PX * window.devicePixelRatio;
  const mask = document.createElement("canvas");
  mask.width = Math.ceil(canvas.width / cell);
  mask.height = Math.ceil(canvas.height / cell);
  const maskContext = mask.getContext("2d")!;
  const pixels = maskContext.createImageData(mask.width, mask.height);
  const starts = Array.from(
    { length: mask.width * mask.height },
    (_, index) => (((index % mask.width) / mask.width + Math.random()) / 2) * (1 - FADE),
  );

  const startTime = performance.now();
  const draw = (now: number) => {
    const progress = Math.min(Math.max(now - startTime, 0) / DURATION_MS, 1);
    starts.forEach((start, index) => {
      const faded = Math.min(Math.max((progress - start) / FADE, 0), 1);
      pixels.data[index * 4 + 3] = 255 * (1 - faded * faded * (3 - 2 * faded));
    });
    maskContext.putImageData(pixels, 0, 0);

    context.globalCompositeOperation = "copy";
    context.imageSmoothingEnabled = false;
    context.drawImage(mask, 0, 0, mask.width * cell, mask.height * cell);
    context.globalCompositeOperation = "source-in";
    context.imageSmoothingEnabled = true;
    context.drawImage(image, (canvas.width - width) * focusX, (canvas.height - height) * focusY, width, height);

    if (progress < 1) requestAnimationFrame(draw);
    else onDone();
  };
  draw(startTime);
}
