"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { savePostAction } from "@/app/admin/(panel)/actions";
import { Field, FormError, inputClass } from "./fields";

const CATEGORIES = ["News", "Running", "Training", "Product", "Community", "Lifestyle"];

export type BlogFormValues = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  coverImageUrl: string;
  isPublished: boolean;
  publishDate: string;
};

const EMPTY: BlogFormValues = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  category: "News",
  author: "",
  coverImageUrl: "",
  isPublished: false,
  publishDate: "",
};

export default function BlogForm({
  postId = null,
  initial = EMPTY,
}: {
  postId?: string | null;
  initial?: BlogFormValues;
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof BlogFormValues>(key: K, value: BlogFormValues[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  // Kategori lama yang tidak ada di daftar tetap ditampilkan supaya tidak hilang saat disimpan.
  const categories = CATEGORIES.includes(initial.category) ? CATEGORIES : [initial.category, ...CATEGORIES];
  const cover = form.coverImageUrl.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const result = await savePostAction(postId, form);
      if (result.ok) {
        router.push("/admin/blog");
        return;
      }
      setError(result.error);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setSaving(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg p-8 max-w-4xl space-y-6">
      <Field label="Headline *">
        {(id) => (
          <input
            id={id}
            type="text"
            required
            maxLength={200}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className={inputClass}
            placeholder="Enter headline"
          />
        )}
      </Field>

      <Field label="Slug" hint="Address of the article. Leave empty to create it from the headline.">
        {(id) => (
          <input
            id={id}
            type="text"
            maxLength={100}
            value={form.slug}
            onChange={(e) => set("slug", e.target.value)}
            className={inputClass}
          />
        )}
      </Field>

      <Field label="Subheadline">
        {(id) => (
          <textarea
            id={id}
            rows={3}
            maxLength={500}
            value={form.excerpt}
            onChange={(e) => set("excerpt", e.target.value)}
            className={inputClass}
            placeholder="Enter subheadline"
          />
        )}
      </Field>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Field label="Category *">
          {(id) => (
            <select
              id={id}
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              className={inputClass}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Author" hint="Leave empty to use AERUN.">
          {(id) => (
            <input
              id={id}
              type="text"
              maxLength={100}
              value={form.author}
              onChange={(e) => set("author", e.target.value)}
              className={inputClass}
              placeholder="Enter author name"
            />
          )}
        </Field>
      </div>

      <Field
        label="Image"
        hint="Enter an https:// URL or a path in the public folder, such as /images/hero/hero-3.png."
      >
        {(id) => (
          <input
            id={id}
            type="text"
            value={form.coverImageUrl}
            onChange={(e) => set("coverImageUrl", e.target.value)}
            className={inputClass}
            placeholder="https://..."
          />
        )}
      </Field>
      {/^(https:\/\/\S+|\/(?!\/)\S+)$/.test(cover) && (
        <div className="relative w-full h-80 rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
          <Image src={cover} alt="Image preview" fill className="object-cover" unoptimized />
        </div>
      )}

      <Field label="Content" hint="Separate paragraphs with an empty line.">
        {(id) => (
          <textarea
            id={id}
            rows={12}
            value={form.content}
            onChange={(e) => set("content", e.target.value)}
            className={inputClass}
            placeholder="Enter blog content"
          />
        )}
      </Field>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <Field label="Publish Date" hint="Leave empty to use today. A future date publishes on that day (WIB).">
          {(id) => (
            <input
              id={id}
              type="date"
              value={form.publishDate}
              onChange={(e) => set("publishDate", e.target.value)}
              className={inputClass}
            />
          )}
        </Field>
        <label className="flex items-center gap-2 text-sm text-gray-900 md:mt-9">
          <input type="checkbox" checked={form.isPublished} onChange={(e) => set("isPublished", e.target.checked)} />
          Published (visible in the store)
        </label>
      </div>

      <FormError message={error} />

      <div className="flex items-center gap-4 pt-4">
        <button
          type="submit"
          disabled={saving}
          className="bg-black text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-800 transition-colors disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Post"}
        </button>
        <Link
          href="/admin/blog"
          className="border border-gray-300 text-gray-900 px-6 py-3 rounded-lg font-normal hover:bg-gray-50 transition-colors"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
