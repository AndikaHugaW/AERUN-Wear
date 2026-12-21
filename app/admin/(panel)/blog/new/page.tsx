import Link from "next/link";
import BlogForm from "@/components/admin/BlogForm";
import { requireAdmin } from "@/lib/auth/session";

export default async function NewBlogPost() {
  await requireAdmin();
  return (
    <div className="p-8">
      <div className="mb-8">
        <Link href="/admin/blog" className="inline-block text-gray-600 hover:text-gray-900 mb-4">
          ← Back to Blog Posts
        </Link>
        <h1 className="text-3xl font-medium text-gray-900">Add New Blog Post</h1>
      </div>
      <BlogForm />
    </div>
  );
}
