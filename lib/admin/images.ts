import "server-only";
import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { AdminError } from "./result";
import type { ImageUpload } from "./validation";

const UPLOAD_URL_SECONDS = 5 * 60;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new AdminError(`Image upload is not set up yet: ${name} is missing.`);
  return value;
}

/** Membuat URL sekali pakai supaya browser admin mengunggah langsung ke R2. */
export async function createImageUpload({ type, size }: ImageUpload): Promise<{ uploadUrl: string; url: string }> {
  const publicUrl = requireEnv("R2_PUBLIC_URL");
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${requireEnv("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
    },
    // Bawaan SDK menyisipkan checksum file kosong ke URL, sehingga unggahan dari browser ditolak.
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  const key = `products/${randomUUID()}.${type.split("/")[1]}`;
  const command = new PutObjectCommand({
    Bucket: requireEnv("R2_BUCKET"),
    Key: key,
    ContentType: type,
    ContentLength: size,
  });
  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: UPLOAD_URL_SECONDS,
    // Kunci tipe dan ukuran: file yang berbeda dari yang divalidasi akan ditolak R2.
    signableHeaders: new Set(["host", "content-type", "content-length"]),
  });
  return { uploadUrl, url: `${publicUrl}/${key}` };
}

/** Key objek R2 dari URL publiknya; null jika gambar bukan dari R2. */
export function storageKeyFromUrl(url: string): string | null {
  const prefix = `${process.env.R2_PUBLIC_URL}/`;
  return url.startsWith(prefix) ? url.slice(prefix.length) : null;
}
