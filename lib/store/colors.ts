const INK = "#111111";
const WHITE = "#FFFFFF";

/** Nama warna varian (huruf kecil, ID dan EN) ke hex. Tambahkan di sini jika admin memakai nama warna baru. */
const COLOR_HEX = new Map(Object.entries({
  hitam: "#000000",
  black: "#000000",
  putih: "#FFFFFF",
  white: "#FFFFFF",
  "putih tulang": "#F8F5EC",
  "off white": "#F8F5EC",
  "abu-abu": "#9CA3AF",
  "abu abu": "#9CA3AF",
  abu: "#9CA3AF",
  grey: "#9CA3AF",
  gray: "#9CA3AF",
  "abu-abu muda": "#D1D5DB",
  "light grey": "#D1D5DB",
  "light gray": "#D1D5DB",
  "abu-abu tua": "#4B5563",
  "dark grey": "#4B5563",
  "dark gray": "#4B5563",
  arang: "#36393F",
  charcoal: "#36393F",
  perak: "#C0C0C0",
  silver: "#C0C0C0",
  merah: "#D0021B",
  red: "#D0021B",
  crimson: "#B80F2E",
  marun: "#6D1A2D",
  maroon: "#6D1A2D",
  oranye: "#F97316",
  oren: "#F97316",
  orange: "#F97316",
  kuning: "#FACC15",
  yellow: "#FACC15",
  emas: "#D4AF37",
  gold: "#D4AF37",
  volt: "#CEFF00",
  lime: "#A3E635",
  hijau: "#15803D",
  green: "#15803D",
  olive: "#5B5F33",
  zaitun: "#5B5F33",
  army: "#4B5320",
  mint: "#A7E8D0",
  tosca: "#2DD4BF",
  toska: "#2DD4BF",
  teal: "#0F766E",
  biru: "#1D4ED8",
  blue: "#1D4ED8",
  "biru muda": "#93C5FD",
  "light blue": "#93C5FD",
  "biru tua": "#1B2A4A",
  "biru dongker": "#1B2A4A",
  navy: "#1B2A4A",
  ungu: "#7E22CE",
  purple: "#7E22CE",
  lilac: "#C8A2C8",
  lilak: "#C8A2C8",
  lavender: "#C4B5FD",
  pink: "#F9A8C9",
  "merah muda": "#F9A8C9",
  "neon pink": "#FF3D8B",
  cokelat: "#6B4226",
  coklat: "#6B4226",
  brown: "#6B4226",
  khaki: "#C3B091",
  beige: "#E8DCC4",
  krem: "#F3E9D2",
  cream: "#F3E9D2",
}));

/** Pilihan di palet form produk admin. Semua namanya harus ada di COLOR_HEX. */
export const COLOR_CHOICES = [
  "Black",
  "Charcoal",
  "Dark Grey",
  "Grey",
  "Light Grey",
  "Silver",
  "White",
  "Off White",
  "Cream",
  "Beige",
  "Khaki",
  "Brown",
  "Maroon",
  "Crimson",
  "Red",
  "Neon Pink",
  "Pink",
  "Lilac",
  "Lavender",
  "Purple",
  "Navy",
  "Blue",
  "Light Blue",
  "Teal",
  "Tosca",
  "Mint",
  "Green",
  "Olive",
  "Army",
  "Lime",
  "Volt",
  "Yellow",
  "Gold",
  "Orange",
];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rasio kontras WCAG, 1 sampai 21. */
function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * Gaya tombol untuk nama warna varian, tidak peka huruf besar/kecil. Warna yang tidak dikenal menjadi putih.
 * `known`: nama warnanya ada di peta.
 * `twoTone`: dua warna seperti "Black/White"; teksnya tidak terbaca di atas tombol, jadi ditulis di bawahnya.
 */
export function getColorStyle(name: string): {
  background: string;
  color: string;
  known: boolean;
  twoTone: boolean;
} {
  const hexes = name.split("/").map((part) => COLOR_HEX.get(part.trim().toLowerCase()));
  if (hexes.length === 2 && hexes[0] && hexes[1]) {
    const background = `linear-gradient(90deg, ${hexes[0]} 50%, ${hexes[1]} 50%)`;
    return { background, color: INK, known: true, twoTone: true };
  }
  const hex = hexes.length === 1 ? hexes[0] : undefined;
  const background = hex ?? WHITE;
  const color = contrast(background, INK) >= contrast(background, WHITE) ? INK : WHITE;
  return { background, color, known: hex !== undefined, twoTone: false };
}
