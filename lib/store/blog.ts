import "server-only";
import { and, desc, eq, isNotNull, lte } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { blogPosts } from "@/lib/db/schema";

export interface BlogCardData {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl: string | null;
  publishedAt: Date | null;
}

/** Artikel yang sudah terbit, terbaru dulu. */
export async function getLatestPosts(limit = 3): Promise<BlogCardData[]> {
  return getDb()
    .select({
      id: blogPosts.id,
      slug: blogPosts.slug,
      title: blogPosts.title,
      excerpt: blogPosts.excerpt,
      coverImageUrl: blogPosts.coverImageUrl,
      publishedAt: blogPosts.publishedAt,
    })
    .from(blogPosts)
    .where(and(eq(blogPosts.isPublished, true), isNotNull(blogPosts.publishedAt), lte(blogPosts.publishedAt, new Date())))
    .orderBy(desc(blogPosts.publishedAt))
    .limit(limit);
}
