import Link from "next/link";
import { CATEGORY_LABELS, STORE_NAME } from "@/lib/config";

const COLUMNS = [
  {
    title: "Belanja",
    links: [
      { href: "/products", label: "Semua Produk" },
      ...Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ href: `/products?category=${value}`, label })),
    ],
  },
  {
    title: "Bantuan",
    links: [
      { href: "/service", label: "Cara Belanja" },
      { href: "/track", label: "Lacak Pesanan" },
    ],
  },
  { title: "Cerita", links: [{ href: "/aboutus", label: "Blog" }] },
];

export default function Footer() {
  return (
    <footer className="bg-white py-16 border-t border-gray-200">
      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          <p className="text-2xl font-bold text-black">{STORE_NAME}</p>
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-semibold text-black mb-4 uppercase tracking-wider">{column.title}</h3>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-gray-600 hover:text-black transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-200 pt-8 mt-8">
          <p className="text-sm text-gray-600">
            © {new Date().getFullYear()} {STORE_NAME}
          </p>
        </div>
      </div>
    </footer>
  );
}
