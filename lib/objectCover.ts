/** Letak dan ukuran foto di dalam bingkai `width` x `height`, mengikuti object-cover dan object-position foto itu. */
export function objectCover(image: HTMLImageElement, width: number, height: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  const [focusX, focusY] = getComputedStyle(image).objectPosition.split(" ").map((value) => parseFloat(value) / 100);
  return { x: (width - w) * focusX, y: (height - h) * focusY, w, h };
}
