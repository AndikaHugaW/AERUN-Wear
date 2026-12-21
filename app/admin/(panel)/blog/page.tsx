import Image from "next/image";
import Link from "next/link";
import { deletePostAction } from "@/app/admin/(panel)/actions";
import DeleteButton from "@/components/admin/DeleteButton";
import { listAdminPosts } from "@/lib/admin/blog";
import { formatDate } from "@/lib/admin/dates";
import { requireAdmin } from "@/lib/auth/session";
import type { BlogPost } from "@/lib/db/schema";
import { PLACEHOLDER_IMAGE } from "@/lib/store/catalog";

function statusText(post: BlogPost): string {
  if (!post.isPublished || !post.publishedAt) return "Draft";
  return post.publishedAt > new Date()
    ? `Scheduled for ${formatDate(post.publishedAt)}`
    : `Published ${formatDate(post.publishedAt)}`;
}

export default async function AdminBlog() {
  await requireAdmin();
  const posts = await listAdminPosts();

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-medium text-gray-900">Blog Posts</h1>
          <p className="text-gray-600 mt-1">Manage your blog posts</p>
        </div>
        <Link
          href="/admin/blog/new"
          className="bg-black text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-800 transition-colors"
        >
          Add New Post
        </Link>
      </div>

      {posts.length === 0 ? (
        <div className="bg-white rounded-lg p-12 text-center">
          <p className="text-gray-600 mb-4">No blog posts found</p>
          <Link
            href="/admin/blog/new"
            className="inline-block bg-black text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-800 transition-colors"
          >
            Create Your First Post
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((post) => (
            <div
              key={post.id}
              className="bg-white rounded-lg overflow-hidden border border-gray-200 hover:shadow-lg transition-shadow flex flex-col"
            >
              <div className="relative w-full aspect-[4/3] overflow-hidden bg-gray-100">
                <Image
                  src={post.coverImageUrl ?? PLACEHOLDER_IMAGE}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div className="p-4 flex flex-col flex-1">
                <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                  <span className="inline-block bg-red-500/20 text-red-600 px-2 py-0.5 rounded-full font-medium border border-red-500/30">
                    {post.category}
                  </span>
                  <span className="text-gray-600">{statusText(post)}</span>
                </div>
                <h2 className="text-lg font-medium text-gray-900 mb-2 line-clamp-2">{post.title}</h2>
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{post.excerpt}</p>
                <div className="mt-auto flex items-center gap-2">
                  <Link
                    href={`/admin/blog/${post.id}/edit`}
                    className="flex-1 bg-gray-100 text-gray-900 px-4 py-2 rounded-lg font-medium hover:bg-gray-200 transition-colors text-center"
                  >
                    Edit
                  </Link>
                  <DeleteButton
                    id={post.id}
                    action={deletePostAction}
                    confirmText={`Are you sure you want to delete "${post.title}"?`}
                    className="flex-1 bg-red-100 text-red-700 px-4 py-2 rounded-lg font-medium hover:bg-red-200 transition-colors"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
