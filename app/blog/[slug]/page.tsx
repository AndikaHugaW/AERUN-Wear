import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getDateFormatter, getT } from "@/lib/i18n/server";
import { getLatestPosts, getPostBySlug } from "@/lib/store/blog";
import { PLACEHOLDER_IMAGE } from "@/lib/store/catalog";

export const dynamic = "force-dynamic";

const getPost = cache(getPostBySlug);

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const post = await getPost(params.slug);
  return post
    ? { title: `${post.title} | AERUN Wear`, description: post.excerpt || undefined }
    : { title: `${getT()("Artikel tidak ditemukan")} | AERUN Wear` };
}

export default async function BlogDetail({ params }: { params: { slug: string } }) {
  const post = await getPost(params.slug);
  if (!post) notFound();
  const t = getT();
  const dateFormatter = getDateFormatter({ dateStyle: "long" });
  const related = (await getLatestPosts(4)).filter((p) => p.id !== post.id).slice(0, 3);
  const paragraphs = post.content.split(/\r?\n\s*\r?\n/).filter((p) => p.trim());

  return (
    <main className="min-h-screen bg-white">
      <section className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 md:py-12">
        <div className="w-full max-w-4xl 2xl:max-w-screen-2xl mx-auto space-y-8">
          <div className="flex flex-col items-center space-y-4">
            <div className="flex items-center gap-4">
              <span className="inline-block bg-red-500/20 text-red-600 px-4 py-1.5 rounded-full text-sm font-medium border border-red-500/30">
                {post.category}
              </span>
              {post.publishedAt && (
                <span className="text-sm text-gray-600">{dateFormatter.format(post.publishedAt)}</span>
              )}
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-medium text-black leading-tight text-center">
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="text-lg font-normal text-gray-600 leading-relaxed max-w-3xl text-center">{post.excerpt}</p>
            )}
            <p className="text-sm text-gray-600">{t("Oleh {author}", { author: post.author })}</p>
          </div>

          {post.coverImageUrl && (
            <div className="relative w-full max-w-4xl 2xl:max-w-screen-2xl mx-auto aspect-[4/3] rounded-lg overflow-hidden bg-gray-100">
              <Image src={post.coverImageUrl} alt="" fill className="object-cover" unoptimized priority />
            </div>
          )}

          <div className="max-w-3xl mx-auto text-base text-gray-800 leading-relaxed">
            {paragraphs.map((p, i) => (
              <p key={i} className="mb-6 whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 md:py-12">
          <div className="w-full max-w-4xl 2xl:max-w-screen-2xl mx-auto">
            <h2 className="text-2xl md:text-3xl font-medium text-black mb-8">{t("Artikel Lainnya")}</h2>
            <div className="grid md:grid-cols-3 gap-8">
              {related.map((article) => (
                <Link key={article.id} href={`/blog/${article.slug}`} className="group block space-y-4">
                  <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-gray-100">
                    <Image
                      src={article.coverImageUrl ?? PLACEHOLDER_IMAGE}
                      alt=""
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      unoptimized
                    />
                  </div>
                  <h3 className="text-lg font-medium text-black group-hover:text-gray-600 transition-colors line-clamp-2">
                    {article.title}
                  </h3>
                  {article.publishedAt && (
                    <p className="text-sm text-gray-600">{dateFormatter.format(article.publishedAt)}</p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 py-8 md:py-12">
        <div className="w-full max-w-4xl 2xl:max-w-screen-2xl mx-auto">
          <Link href="/blog" className="text-gray-600 hover:text-black transition-colors">
            {t("← Kembali ke Blog")}
          </Link>
        </div>
      </section>
    </main>
  );
}
