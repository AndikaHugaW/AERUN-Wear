import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import BlogForm from "@/components/admin/BlogForm";
import { getAdminPost } from "@/lib/admin/blog";
import { toWibDate } from "@/lib/admin/dates";
import { requireAdmin } from "@/lib/auth/session";

export default async function EditBlogPost({ params }: { params: { id: string } }) {
  await requireAdmin();
  const post = z.uuid().safeParse(params.id).success ? await getAdminPost(params.id) : null;
  if (!post) notFound();

  return (
    <div className="p-8">
      <div className="mb-8">
        <Link href="/admin/blog" className="inline-block text-gray-600 hover:text-gray-900 mb-4">
          ← Back to Blog Posts
        </Link>
        <h1 className="text-3xl font-medium text-gray-900">Edit Blog Post</h1>
      </div>
      <BlogForm
        postId={post.id}
        initial={{
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          content: post.content,
          category: post.category,
          author: post.author,
          coverImageUrl: post.coverImageUrl ?? "",
          isPublished: post.isPublished,
          publishDate: post.publishedAt ? toWibDate(post.publishedAt) : "",
        }}
      />
    </div>
  );
}
