"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createImageUploadAction, saveProductAction } from "@/app/admin/(panel)/actions";
import {
  AVAILABILITY_LABELS,
  DEFAULT_PRE_ORDER_TERMS,
  GENDER_LABELS,
  IMAGE_MAX_SIDE,
  IMAGE_QUALITY,
  IMAGE_TYPES,
  MAX_IMAGE_MB,
  PRODUCT_STATUS_LABELS,
} from "@/lib/config";
import type { Taxonomy } from "@/lib/store/catalog";
import ColorFields, { type ColorRow } from "./ColorFields";
import { Field, FormError, inputClass, toNumber, toNumberOrNull } from "./fields";

type VariantRow = {
  key: string;
  id?: string;
  size: string;
  /** Kunci di ProductFormValues.colors. */
  colorKey: string;
  sku: string;
  stock: string;
  initialStock: number;
};

export type ProductFormValues = {
  name: string;
  nameEn: string;
  slug: string;
  description: string;
  descriptionEn: string;
  categoryId: string;
  styleIds: string[];
  gender: string;
  price: string;
  compareAtPrice: string;
  availability: string;
  preOrderEstimate: string;
  preOrderTerms: string;
  status: string;
  isFeatured: boolean;
  images: string[];
  colors: ColorRow[];
  variants: VariantRow[];
};

const EMPTY: ProductFormValues = {
  name: "",
  nameEn: "",
  slug: "",
  description: "",
  descriptionEn: "",
  categoryId: "",
  styleIds: [],
  gender: "unisex",
  price: "",
  compareAtPrice: "",
  availability: "ready",
  preOrderEstimate: "",
  preOrderTerms: "",
  status: "active",
  isFeatured: false,
  images: [""],
  colors: [{ key: "new-0", name: "" }],
  variants: [{ key: "new-0", size: "", colorKey: "new-0", sku: "", stock: "0", initialStock: 0 }],
};

const MAX_IMAGES = 8;
const isPreviewable = (url: string) => /^(https:\/\/\S+|\/(?!\/)\S+)$/.test(url.trim());

/** Mengecilkan foto di browser. File asli dipakai kalau browser tidak bisa membuat WebP atau hasilnya tidak lebih kecil. */
async function compressImage(file: File): Promise<Blob> {
  const photo = await createImageBitmap(file).catch(() => null);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!photo || !context) return file;
  const scale = Math.min(1, IMAGE_MAX_SIDE / Math.max(photo.width, photo.height));
  canvas.width = Math.round(photo.width * scale);
  canvas.height = Math.round(photo.height * scale);
  context.imageSmoothingQuality = "high";
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const webp = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", IMAGE_QUALITY));
  return webp?.type === "image/webp" && webp.size < file.size ? webp : file;
}

async function uploadImage(file: File): Promise<string> {
  const image = await compressImage(file);
  const target = await createImageUploadAction({ type: image.type, size: image.size });
  if (!target.ok) throw new Error(target.error);
  const response = await fetch(target.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": image.type },
    body: image,
  }).catch(() => null);
  if (!response?.ok) throw new Error("The upload to image storage failed. Please try again.");
  return target.url;
}

const options = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));

export default function ProductForm({
  productId = null,
  initial = EMPTY,
  categories,
  styles,
}: {
  productId?: string | null;
  initial?: ProductFormValues;
  categories: Taxonomy[];
  styles: Taxonomy[];
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [nextKey, setNextKey] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const isPreOrder = form.availability === "pre_order";
  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const setVariant = (key: string, patch: Partial<VariantRow>) =>
    setForm((f) => ({ ...f, variants: f.variants.map((v) => (v.key === key ? { ...v, ...patch } : v)) }));

  const addVariant = () => {
    const last = form.variants[form.variants.length - 1];
    const colorKey = last?.colorKey ?? form.colors[0].key;
    set("variants", [
      ...form.variants,
      { key: `new-${nextKey}`, size: "", colorKey, sku: "", stock: "0", initialStock: 0 },
    ]);
    setNextKey(nextKey + 1);
  };

  const addColor = () => {
    const colorKey = `new-${nextKey}`;
    const sizes = [...new Set(form.variants.map((v) => v.size))];
    setForm({
      ...form,
      colors: [...form.colors, { key: colorKey, name: "" }],
      variants: [
        ...form.variants,
        ...sizes.map((size, i) => ({
          key: `new-${nextKey + i}`,
          size,
          colorKey,
          sku: "",
          stock: "0",
          initialStock: 0,
        })),
      ],
    });
    setNextKey(nextKey + sizes.length);
  };

  const removeColor = (key: string) =>
    setForm((f) => ({
      ...f,
      colors: f.colors.filter((c) => c.key !== key),
      variants: f.variants.filter((v) => v.colorKey !== key),
    }));

  const uploadImages = async (files: File[]) => {
    if (form.images.filter((url) => url.trim()).length + files.length > MAX_IMAGES) {
      setUploadError(`Use at most ${MAX_IMAGES} images.`);
      return;
    }
    setUploading(true);
    setUploadError(null);
    for (const file of files) {
      try {
        const url = await uploadImage(file);
        setForm((f) => ({ ...f, images: [...f.images.filter((x) => x.trim()), url] }));
      } catch (e) {
        setUploadError(`${file.name}: ${e instanceof Error ? e.message : "The upload failed."}`);
        break;
      }
    }
    setUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const unused = form.colors.find((color) => !form.variants.some((v) => v.colorKey === color.key));
    if (unused) {
      setError(`No variant uses the color ${unused.name}. Add a variant for it or remove the color.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const { colors, ...values } = form;
      const result = await saveProductAction(productId, {
        ...values,
        price: toNumber(form.price),
        compareAtPrice: toNumberOrNull(form.compareAtPrice),
        images: form.images.map((url) => url.trim()).filter(Boolean),
        variants: form.variants.map(({ key: _key, colorKey, stock, ...v }) => ({
          ...v,
          color: colors.find((c) => c.key === colorKey)?.name ?? "",
          stock: toNumber(stock),
        })),
      });
      if (result.ok) {
        router.push("/admin/products");
        return;
      }
      setError(result.error);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setSaving(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-lg p-6 space-y-6">
      <Field label="Product Name (Indonesian) *">
        {(id) => (
          <input
            id={id}
            type="text"
            required
            maxLength={120}
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            className={inputClass}
            placeholder="Enter product name"
          />
        )}
      </Field>

      <Field label="Product Name (English)" hint="Shown when visitors choose English. Leave empty to use the Indonesian text.">
        {(id) => (
          <input
            id={id}
            type="text"
            maxLength={120}
            value={form.nameEn}
            onChange={(e) => set("nameEn", e.target.value)}
            className={inputClass}
          />
        )}
      </Field>

      <Field label="Slug" hint="Address of the product page. Leave empty to create it from the name.">
        {(id) => (
          <input
            id={id}
            type="text"
            maxLength={100}
            value={form.slug}
            onChange={(e) => set("slug", e.target.value)}
            className={inputClass}
            placeholder="velocity-race-jersey"
          />
        )}
      </Field>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Field label="Price (Rp) *">
          {(id) => (
            <input
              id={id}
              type="number"
              required
              min={1}
              step={1}
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
              className={inputClass}
              placeholder="289000"
            />
          )}
        </Field>
        <Field label="Compare-at Price (Rp)" hint="Optional. Shown crossed out, must be higher than the price.">
          {(id) => (
            <input
              id={id}
              type="number"
              min={1}
              step={1}
              value={form.compareAtPrice}
              onChange={(e) => set("compareAtPrice", e.target.value)}
              className={inputClass}
            />
          )}
        </Field>
        <Field label="Category *">
          {(id) => (
            <select
              id={id}
              required
              value={form.categoryId}
              onChange={(e) => set("categoryId", e.target.value)}
              className={inputClass}
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Gender *">
          {(id) => (
            <select id={id} value={form.gender} onChange={(e) => set("gender", e.target.value)} className={inputClass}>
              {options(GENDER_LABELS)}
            </select>
          )}
        </Field>
      </div>

      <fieldset>
        <legend className="block text-sm font-normal text-gray-900 mb-2">Style</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {styles.map((style) => (
            <label key={style.id} className="flex items-center gap-2 text-sm text-gray-900">
              <input
                type="checkbox"
                checked={form.styleIds.includes(style.id)}
                onChange={(e) =>
                  set(
                    "styleIds",
                    e.target.checked ? [...form.styleIds, style.id] : form.styleIds.filter((id) => id !== style.id),
                  )
                }
              />
              {style.name}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-gray-600">Optional. A product can have several styles.</p>
      </fieldset>

      <Field label="Description (Indonesian)">
        {(id) => (
          <textarea
            id={id}
            rows={6}
            maxLength={5000}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className={`${inputClass} resize-y`}
            placeholder="Enter product description..."
          />
        )}
      </Field>

      <Field label="Description (English)" hint="Shown when visitors choose English. Leave empty to use the Indonesian text.">
        {(id) => (
          <textarea
            id={id}
            rows={6}
            maxLength={5000}
            value={form.descriptionEn}
            onChange={(e) => set("descriptionEn", e.target.value)}
            className={`${inputClass} resize-y`}
          />
        )}
      </Field>

      <div className="border-t border-gray-200 pt-6 space-y-6">
        <Field label="Availability *">
          {(id) => (
            <select
              id={id}
              value={form.availability}
              onChange={(e) => set("availability", e.target.value)}
              className={inputClass}
            >
              {options(AVAILABILITY_LABELS)}
            </select>
          )}
        </Field>
        {isPreOrder && (
          <>
            <Field label="Shipping Estimate *">
              {(id) => (
                <input
                  id={id}
                  type="text"
                  required
                  maxLength={200}
                  value={form.preOrderEstimate}
                  onChange={(e) => set("preOrderEstimate", e.target.value)}
                  className={inputClass}
                  placeholder="Estimasi kirim 4–6 minggu setelah pembayaran"
                />
              )}
            </Field>
            <Field label="Pre-Order Terms" hint="Leave empty to use the store default (shown in grey).">
              {(id) => (
                <textarea
                  id={id}
                  rows={5}
                  maxLength={2000}
                  value={form.preOrderTerms}
                  onChange={(e) => set("preOrderTerms", e.target.value)}
                  className={`${inputClass} resize-y`}
                  placeholder={DEFAULT_PRE_ORDER_TERMS}
                />
              )}
            </Field>
          </>
        )}
      </div>

      <ColorFields
        colors={form.colors}
        onRename={(key, name) => set("colors", form.colors.map((c) => (c.key === key ? { ...c, name } : c)))}
        onAdd={addColor}
        onRemove={removeColor}
      />

      <fieldset className="min-w-0 border-t border-gray-200 pt-6">
        <legend className="sr-only">Variants</legend>
        <p className="text-sm font-normal text-gray-900 mb-1">Variants *</p>
        <p className="text-xs text-gray-600 mb-4">
          {isPreOrder ? "Pre-order products do not use stock. " : ""}Leave SKU empty to create it automatically.
        </p>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <th className="pb-2 pr-2">Size</th>
                <th className="pb-2 pr-2 w-44">Color</th>
                <th className="pb-2 pr-2">SKU</th>
                <th className="pb-2 pr-2 w-28">Stock</th>
                <th className="pb-2">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {form.variants.map((v, i) => (
                <tr key={v.key}>
                  <td className="pb-2 pr-2">
                    <input
                      aria-label={`Size of variant ${i + 1}`}
                      required
                      maxLength={40}
                      value={v.size}
                      onChange={(e) => setVariant(v.key, { size: e.target.value })}
                      className={inputClass}
                    />
                  </td>
                  <td className="pb-2 pr-2">
                    <select
                      aria-label={`Color of variant ${i + 1}`}
                      value={v.colorKey}
                      onChange={(e) => setVariant(v.key, { colorKey: e.target.value })}
                      className={inputClass}
                    >
                      {form.colors.map((color, index) => (
                        <option key={color.key} value={color.key}>
                          {color.name || `Color ${index + 1}`}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="pb-2 pr-2">
                    <input
                      aria-label={`SKU of variant ${i + 1}`}
                      maxLength={80}
                      value={v.sku}
                      onChange={(e) => setVariant(v.key, { sku: e.target.value })}
                      className={inputClass}
                    />
                  </td>
                  <td className="pb-2 pr-2">
                    <input
                      aria-label={`Stock of variant ${i + 1}`}
                      type="number"
                      required
                      min={0}
                      step={1}
                      disabled={isPreOrder}
                      value={v.stock}
                      onChange={(e) => setVariant(v.key, { stock: e.target.value })}
                      className={`${inputClass} disabled:bg-gray-100 disabled:text-gray-500`}
                    />
                  </td>
                  <td className="pb-2">
                    <button
                      type="button"
                      onClick={() => set("variants", form.variants.filter((x) => x.key !== v.key))}
                      disabled={form.variants.length === 1}
                      className="px-3 py-2 text-sm text-red-600 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          onClick={addVariant}
          className="mt-2 px-4 py-2 border border-gray-300 text-gray-900 rounded-lg hover:bg-gray-50 transition-colors font-normal"
        >
          + Add Variant
        </button>
      </fieldset>

      <fieldset className="border-t border-gray-200 pt-6">
        <legend className="sr-only">Images</legend>
        <p className="text-sm font-normal text-gray-900 mb-1">Product Images</p>
        <p className="text-xs text-gray-600 mb-4">
          Upload JPG, PNG, or WebP files up to {MAX_IMAGE_MB} MB each, or enter a path in the public folder, such as
          /images/products/jersey.jpg. The first image is the main one.
        </p>
        <div className="space-y-3">
          {form.images.map((url, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="relative w-14 h-14 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
                {isPreviewable(url) && (
                  <Image src={url.trim()} alt="" fill sizes="56px" className="object-cover" unoptimized />
                )}
              </div>
              <input
                aria-label={`Image ${i + 1}`}
                type="text"
                value={url}
                onChange={(e) => set("images", form.images.map((x, j) => (j === i ? e.target.value : x)))}
                className={inputClass}
                placeholder="/images/..."
              />
              {i === 0 ? (
                <span className="px-3 py-2 text-sm text-gray-600 whitespace-nowrap">Main image</span>
              ) : (
                <button
                  type="button"
                  onClick={() => set("images", [url, ...form.images.filter((_, j) => j !== i)])}
                  disabled={!url.trim()}
                  className="px-3 py-2 text-sm text-gray-900 whitespace-nowrap rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Set as main
                </button>
              )}
              <button
                type="button"
                onClick={() => set("images", form.images.filter((_, j) => j !== i))}
                className="px-3 py-2 text-sm text-red-600 rounded-lg hover:bg-red-50 transition-colors"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 mb-3 flex flex-wrap gap-3">
          <label className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg hover:bg-gray-50 transition-colors font-normal cursor-pointer focus-within:ring-2 focus-within:ring-black">
            {uploading ? "Uploading..." : "Upload Images"}
            <input
              type="file"
              multiple
              accept={IMAGE_TYPES.join(",")}
              disabled={uploading}
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                uploadImages(files);
              }}
              className="sr-only"
            />
          </label>
          {form.images.length < MAX_IMAGES && (
            <button
              type="button"
              onClick={() => set("images", [...form.images, ""])}
              className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg hover:bg-gray-50 transition-colors font-normal"
            >
              + Add Image Path
            </button>
          )}
        </div>
        <FormError message={uploadError} />
      </fieldset>

      <div className="border-t border-gray-200 pt-6 space-y-6">
        <Field label="Status *" hint="Only active products are visible in the store.">
          {(id) => (
            <select id={id} value={form.status} onChange={(e) => set("status", e.target.value)} className={inputClass}>
              {options(PRODUCT_STATUS_LABELS)}
            </select>
          )}
        </Field>
        <label className="flex items-center gap-2 text-sm text-gray-900">
          <input type="checkbox" checked={form.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} />
          Featured on the home page
        </label>
      </div>

      <FormError message={error} />

      <div className="flex gap-4">
        <button
          type="submit"
          disabled={saving || uploading}
          className="flex-1 px-6 py-3 bg-black text-white rounded-lg font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? "Saving..." : productId ? "Save Changes" : "Create Product"}
        </button>
        <Link
          href="/admin/products"
          className="px-6 py-3 border border-gray-300 text-gray-900 rounded-lg font-normal hover:bg-gray-50 transition-colors"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
