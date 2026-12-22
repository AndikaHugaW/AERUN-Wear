import Link from "next/link";
import ProductCard from "@/components/store/ProductCard";
import WishlistButton from "@/components/store/WishlistButton";
import { requireCustomer } from "@/lib/auth/customer-session";
import { getT } from "@/lib/i18n/server";
import { getWishlistProducts } from "@/lib/store/catalog";

export const metadata = { title: "Wishlist | AERUN Wear", robots: { index: false } };

export default async function WishlistPage() {
  const customer = await requireCustomer("/wishlist");
  const t = getT();
  const products = await getWishlistProducts(customer.id);

  return (
    <main className="min-h-screen bg-white">
      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 border-b border-gray-200">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-medium text-gray-900 mb-2">Wishlist</h1>
          <p className="text-sm text-gray-600 font-normal">{t("{n} produk tersimpan", { n: products.length })}</p>
        </div>
      </div>

      <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8">
        <div className="max-w-7xl mx-auto">
          {products.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-gray-600 font-normal mb-4">{t("Wishlist kamu masih kosong.")}</p>
              <Link
                href="/products"
                className="inline-block bg-black text-white py-3 px-6 rounded-lg font-medium hover:bg-gray-800 transition-colors"
              >
                {t("Lihat Produk")}
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <div key={product.id}>
                  <ProductCard product={product} />
                  <div className="px-4 pb-4">
                    <WishlistButton productId={product.id} slug={product.slug} saved signedIn />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
