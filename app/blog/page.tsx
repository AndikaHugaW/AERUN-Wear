import Image from "next/image";
import Link from "next/link";
import CategoryStrip from "@/components/store/CategoryStrip";
import { getDateFormatter, getT } from "@/lib/i18n/server";
import { getLatestPosts } from "@/lib/store/blog";
import { listCategories, PLACEHOLDER_IMAGE } from "@/lib/store/catalog";

export const dynamic = "force-dynamic";

export const metadata = { title: "Blog | AERUN Wear" };

export default async function Blog() {
  const t = getT();
  const dateFormatter = getDateFormatter({ dateStyle: "medium" });
  // Artikel terbaru jadi sorotan utama, 6 berikutnya di samping, sisanya di bagian detail.
  const [[mainArticle, ...others], categories] = await Promise.all([getLatestPosts(11), listCategories()]);
  const featuredPosts = others.slice(0, 6);
  const articleDetails = others.slice(6);

  return (
    <main className="min-h-screen bg-white">
      {/* Hero Section */}
      {!mainArticle ? (
      <section className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-24 text-center">
        <h1 className="text-3xl md:text-4xl font-medium text-black mb-4">{t("Blog AERUN")}</h1>
        <p className="text-gray-600">{t("Belum ada artikel. Nantikan cerita pertama kami.")}</p>
      </section>
      ) : (
      <section className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 md:py-12">
        <div className="grid lg:grid-cols-3 gap-[31px] items-stretch">
          {/* Main Featured Article - Left Side (2/3 width) */}
          <div className="lg:col-span-2">
            <Link href={`/blog/${mainArticle.slug}`} className="block group">
              {/* Main Image with Content Overlay */}
              <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-black">
                <Image
                  src={mainArticle.coverImageUrl ?? PLACEHOLDER_IMAGE}
                  alt=""
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  unoptimized
                />
                {/* Dark Overlay for better text readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/60 to-black/30"></div>
                
                {/* Content Overlay - Bottom */}
                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 z-10">
                  {/* Category Badge - Bottom Left */}
                  <div className="mb-4">
                    <span className="inline-block bg-red-500/20 text-red-500 px-3 py-1.5 rounded-full text-xs font-bold border border-red-500/30">
                      {mainArticle.category}
                    </span>
                  </div>

                  {/* Headline - White text */}
                  <h1 className="text-3xl md:text-4xl lg:text-5xl font-medium text-white mb-4 leading-tight">
                    {mainArticle.title}
                  </h1>

                  {/* Description - White text */}
                  <p className="text-lg md:text-xl font-normal text-white mb-4 leading-relaxed">
                    {mainArticle.excerpt}
                  </p>
                </div>
              </div>
            </Link>
          </div>

          {/* Sidebar - Right Side (1/3 width) */}
          <div className="lg:col-span-1">
            <h2 className="text-2xl md:text-3xl font-medium text-black mb-6">{t("Artikel lainnya")}</h2>
            <div className="space-y-6">
              {featuredPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="block group"
                >
                  <div className="flex gap-4">
                    {/* Thumbnail */}
                    <div className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden">
                      <Image
                        src={post.coverImageUrl ?? PLACEHOLDER_IMAGE}
                        alt=""
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        unoptimized
                      />
                    </div>

                    {/* Text Content */}
                    <div className="flex-1 min-w-0">
                      {/* Category Badge - Red Transparent */}
                      <div className="mb-2">
                        <span className="inline-block bg-red-500/20 text-red-600 px-2 py-0.5 rounded-full text-xs font-medium border border-red-500/30">
                          {post.category}
                        </span>
                      </div>
                      
                      {/* Headline */}
                      <h3 className="text-sm font-medium text-black leading-snug group-hover:text-gray-600 transition-colors mb-2 line-clamp-2">
                        {post.title}
                      </h3>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Kategori produk */}
      <section className="w-full lg:px-12 xl:px-16 2xl:px-24 py-12">
        <h2 className="px-6 sm:px-8 lg:px-0 text-2xl md:text-3xl font-medium text-black mb-6">{t("Belanja per kategori")}</h2>
        <CategoryStrip categories={categories} />
      </section>

      {/* Article Detail Section */}
      <section className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-12">
        <div className="space-y-12">
          {articleDetails.map((article, index, array) => (
            <Link key={article.id} href={`/blog/${article.slug}`} className={`block grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch ${index !== array.length - 1 ? 'pb-12 border-b border-gray-300' : ''}`}>
              {/* Text Content - Left Side */}
              <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  {/* Sub-category aligned with top of image */}
                  <div>
                    <span className="inline-block bg-red-500/20 text-red-600 px-3 py-1 rounded-full text-sm font-medium border border-red-500/30">
                      {article.category}
                    </span>
                  </div>

                  {/* Headline */}
                  <h2 className="text-lg md:text-xl lg:text-2xl font-medium text-black leading-tight">
                    {article.title}
                  </h2>

                  {/* Sub-headline */}
                  <p className="text-base text-gray-600">
                    {article.excerpt}
                  </p>

                  {/* Author and Date */}
                  <p className="text-sm text-gray-500">
                    {article.author}
                    {article.publishedAt && ` / ${dateFormatter.format(article.publishedAt)}`}
                  </p>
                </div>
              </div>

              {/* Image Content - Right Side */}
              <div className="lg:col-span-7 relative w-full h-full min-h-[500px] lg:min-h-[600px] overflow-hidden">
                <Image
                  src={article.coverImageUrl ?? PLACEHOLDER_IMAGE}
                  alt=""
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}

