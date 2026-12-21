import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import HeroSection from "@/components/HeroSection";
import ScrollReveal from "@/components/ScrollReveal";
import CategoryStrip from "@/components/store/CategoryStrip";
import ProductCard from "@/components/store/ProductCard";
import { CATEGORIES } from "@/lib/config";
import { getLatestPosts } from "@/lib/store/blog";
import { getFeaturedProducts, listProducts, parseProductFilters } from "@/lib/store/catalog";

export const dynamic = "force-dynamic";

const dateFormatter = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });

/** Beranda tetap tampil tanpa bagian yang datanya gagal dimuat. */
async function orEmpty<T>(query: Promise<T[]>): Promise<T[]> {
  try {
    return await query;
  } catch (error) {
    console.error("Home query failed:", error);
    return [];
  }
}

export default async function Home() {
  const [featured, products, articles] = await Promise.all([
    orEmpty(getFeaturedProducts(6)),
    orEmpty(listProducts(parseProductFilters({ sort: "newest" }))),
    orEmpty(getLatestPosts(3)),
  ]);
  const newest = products.filter((product) => !featured.some((f) => f.id === product.id)).slice(0, 3);

  return (
    <main className="min-h-screen overflow-x-clip">
      <HeroSection />

      {/* Promotional Banner */}
      <section className="bg-black text-white py-4 w-full">
        <div className="flex items-center justify-center px-6 text-center">
          <span className="text-lg md:text-xl font-bold uppercase tracking-wider">
            PRE-ORDER JAKET DIBUKA <span className="text-red-500">*</span> JERSEY, CELANA &amp; KAOS KAKI READY STOCK{" "}
            <span className="text-red-500">*</span>
          </span>
        </div>
      </section>

      {/* Category Strip Section */}
      <section className="pt-16 md:pt-24 bg-white">
        <div className="w-full lg:px-12 xl:px-16 2xl:px-24">
          <div className="flex items-center justify-between px-6 sm:px-8 lg:px-0 mb-8 md:mb-12">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-black uppercase tracking-tight">Kategori</h2>
            <Link href="/products" className="text-sm md:text-base text-gray-600 hover:text-black transition-colors">
              Semua produk
            </Link>
          </div>
          <CategoryStrip categories={CATEGORIES} />
        </div>
      </section>

      {/* Products Showcase Section */}
      <ScrollReveal direction="up" delay={0.1}>
        <section className="py-24 md:py-32 lg:py-40 bg-white">
          <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
            {featured.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                {featured.map((product, index) => (
                  <ScrollReveal key={product.id} direction="up" delay={index * 0.1} duration={0.5}>
                    <ProductCard product={product} />
                  </ScrollReveal>
                ))}
              </div>
            )}

            <ScrollReveal direction="up" delay={0.3}>
              <div className="mt-12">
                <h3 className="text-base sm:text-lg md:text-xl font-bold text-black mb-6 uppercase tracking-tight leading-tight">
                  RUNNING APPAREL UNTUK
                  <br />
                  JALAN RAYA DAN JALANAN KOTA.
                </h3>
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 bg-black text-white px-6 sm:px-8 py-3 rounded-lg font-semibold hover:bg-gray-900 transition-colors text-sm sm:text-base uppercase"
                >
                  LIHAT SEMUA
                  <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </ScrollReveal>

      {/* Newest Products Section */}
      {newest.length > 0 && (
        <ScrollReveal direction="up" delay={0.1}>
          <section className="py-16 md:py-24 bg-white">
            <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
              <div className="flex items-center justify-between mb-8 md:mb-12">
                <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-black uppercase tracking-tight">
                  Produk Terbaru
                </h2>
                <Link href="/products" className="text-sm md:text-base text-gray-600 hover:text-black transition-colors">
                  Semua produk
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {newest.map((product, index) => (
                  <ScrollReveal key={product.id} direction="up" delay={index * 0.1} duration={0.5}>
                    <ProductCard product={product} />
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* Category Grid Section */}
      <ScrollReveal direction="up" delay={0.1}>
        <section className="py-16 md:py-24 bg-white">
          <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
            <ScrollReveal direction="down" delay={0.05}>
              <div className="flex items-center justify-between mb-8 md:mb-12">
                <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-black uppercase tracking-tight">
                  Kategori
                </h2>
                <Link href="/products" className="text-sm md:text-base text-gray-600 hover:text-black transition-colors">
                  Semua produk
                </Link>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left" delay={0.1} duration={0.8}>
              <div className="w-full h-px bg-gray-300 mb-8 md:mb-12"></div>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8">
              {CATEGORIES.map((category, index) => (
                <ScrollReveal key={category.slug} direction="up" delay={0.1 * (index + 1)} duration={0.5}>
                  <Link href={`/products?category=${category.slug}`} className="group block">
                    <div className="aspect-[4/3] rounded-lg overflow-hidden">
                      <div className="h-full bg-gradient-to-br from-gray-100 to-gray-200 group-hover:scale-105 transition-transform duration-300" />
                    </div>
                    <div className="mt-4">
                      <p className="text-xs text-gray-400 mb-2">{String(index + 1).padStart(2, "0")}</p>
                      <div className="w-full h-px bg-gray-200 mb-3"></div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-base md:text-lg font-normal text-black">{category.label}</h3>
                        <span className="flex items-center gap-1 text-sm text-gray-500 group-hover:text-black transition-colors">
                          Lihat
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 17L17 7M17 7H7M17 7V17" />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Articles Section */}
      {articles.length > 0 && (
        <ScrollReveal direction="up" delay={0.1}>
          <section className="py-16 bg-white">
            <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24">
              <div className="flex items-center justify-between mb-12">
                <h2 className="text-3xl md:text-4xl font-bold text-black">Artikel</h2>
                <Link href="/blog" className="text-black hover:text-gray-600 transition-colors font-medium">
                  Semua artikel
                </Link>
              </div>
              <div className="grid md:grid-cols-3 gap-8">
                {articles.map((article, index) => (
                  <ScrollReveal key={article.id} direction="up" delay={index * 0.15} duration={0.5}>
                    <Link href={`/blog/${article.slug}`} className="group block space-y-4">
                      <div className="relative w-full aspect-[4/3] overflow-hidden bg-gray-100">
                        {article.coverImageUrl && (
                          <Image
                            src={article.coverImageUrl}
                            alt=""
                            fill
                            sizes="(min-width: 768px) 33vw, 100vw"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                            unoptimized
                          />
                        )}
                      </div>
                      <div className="space-y-2">
                        {article.publishedAt && (
                          <p className="text-sm text-gray-500">{dateFormatter.format(article.publishedAt)}</p>
                        )}
                        <h3 className="text-xl font-normal text-black group-hover:text-gray-600 transition-colors">
                          {article.title}
                        </h3>
                        {article.excerpt && <p className="text-gray-600 text-sm leading-relaxed">{article.excerpt}</p>}
                      </div>
                    </Link>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>
        </ScrollReveal>
      )}

      <ScrollReveal direction="up" delay={0.1}>
        <Footer />
      </ScrollReveal>
    </main>
  );
}
