import "server-only";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { isUniqueViolation } from "@/lib/db/errors";
import { blogPosts, type BlogPost } from "@/lib/db/schema";
import { toWibDate, wibDayStart } from "./dates";
import { AdminError } from "./result";
import { slugify, type BlogPostData } from "./validation";

export async function listAdminPosts(): Promise<BlogPost[]> {
  return getDb().select().from(blogPosts).orderBy(desc(blogPosts.createdAt));
}

export async function getAdminPost(id: string): Promise<BlogPost | null> {
  const [post] = await getDb().select().from(blogPosts).where(eq(blogPosts.id, id)).limit(1);
  return post ?? null;
}

/** Jam terbit yang sudah ada dipertahankan selama tanggalnya tidak diubah. */
function resolvePublishedAt(data: BlogPostData, current: Date | null, now = new Date()): Date | null {
  if (data.publishDate) {
    if (current && toWibDate(current) === data.publishDate) return current;
    return data.publishDate === toWibDate(now) ? now : wibDayStart(data.publishDate);
  }
  return data.isPublished ? now : null;
}

export async function savePost(id: string | null, data: BlogPostData): Promise<void> {
  const slug = data.slug || slugify(data.title);
  if (!slug) throw new AdminError("Enter a slug: it cannot be generated from this headline.");

  const current = id ? await getAdminPost(id) : null;
  if (id && !current) throw new AdminError("Blog post not found. It may have been deleted.");

  const values = {
    title: data.title,
    slug,
    excerpt: data.excerpt,
    content: data.content,
    category: data.category,
    author: data.author,
    coverImageUrl: data.coverImageUrl,
    isPublished: data.isPublished,
    publishedAt: resolvePublishedAt(data, current?.publishedAt ?? null),
  };
  try {
    if (id) await getDb().update(blogPosts).set(values).where(eq(blogPosts.id, id));
    else await getDb().insert(blogPosts).values(values);
  } catch (error) {
    if (isUniqueViolation(error, "blog_posts_slug")) {
      throw new AdminError("Another post already uses this slug.");
    }
    throw error;
  }
}

export async function deletePost(id: string): Promise<void> {
  await getDb().delete(blogPosts).where(eq(blogPosts.id, id));
}
