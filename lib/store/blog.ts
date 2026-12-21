import "server-only";
import { and, desc, eq, lte } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { blogPosts, type BlogPost } from "@/lib/db/schema";

export type BlogCardData = Pick<
  BlogPost,
  "id" | "slug" | "title" | "excerpt" | "category" | "author" | "coverImageUrl" | "publishedAt"
>;

/** Terbit dan tanggal terbitnya sudah lewat. Artikel terjadwal belum ikut (null juga gugur di lte). */
const isLive = () => and(eq(blogPosts.isPublished, true), lte(blogPosts.publishedAt, new Date()));

/** Artikel yang sudah terbit, terbaru dulu. */
export async function getLatestPosts(limit = 3): Promise<BlogCardData[]> {
  return getDb()
    .select({
      id: blogPosts.id,
      slug: blogPosts.slug,
      title: blogPosts.title,
      excerpt: blogPosts.excerpt,
      category: blogPosts.category,
      author: blogPosts.author,
      coverImageUrl: blogPosts.coverImageUrl,
      publishedAt: blogPosts.publishedAt,
    })
    .from(blogPosts)
    .where(isLive())
    .orderBy(desc(blogPosts.publishedAt))
    .limit(limit);
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const [post] = await getDb()
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), isLive()))
    .limit(1);
  return post ?? null;
}
