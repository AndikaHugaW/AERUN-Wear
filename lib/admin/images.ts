import "server-only";
import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { AdminError } from "./result";
import type { ImageUpload } from "./validation";

const BUCKET = "product-images";
const UPLOAD_URL_SECONDS = 5 * 60;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new AdminError(`Image upload is not set up yet: ${name} is missing.`);
  return value;
}

/** Membuat URL sekali pakai supaya browser admin mengunggah langsung ke Neon Object Storage. */
export async function createImageUpload({ type, size }: ImageUpload): Promise<{ uploadUrl: string; url: string }> {
  // Diperiksa lebih dulu: Vercel bisa mengisi AWS_* lainnya sendiri, tetapi tidak yang ini.
  const endpoint = requireEnv("AWS_ENDPOINT_URL_S3");
  const client = new S3Client({
    region: requireEnv("AWS_REGION"),
    endpoint,
    credentials: {
      accessKeyId: requireEnv("AWS_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("AWS_SECRET_ACCESS_KEY"),
    },
    forcePathStyle: true,
    // Bawaan SDK menyisipkan checksum file kosong ke URL, sehingga unggahan dari browser ditolak.
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  const key = `${randomUUID()}.${type.split("/")[1]}`;
  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: type,
    ContentLength: size,
  });
  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: UPLOAD_URL_SECONDS,
    // Kunci tipe dan ukuran: file yang berbeda dari yang divalidasi akan ditolak.
    signableHeaders: new Set(["host", "content-type", "content-length"]),
  });
  return { uploadUrl, url: `${endpoint}/${BUCKET}/${key}` };
}

/** Key objek dari URL publiknya; null jika gambar bukan dari bucket ini. */
export function storageKeyFromUrl(url: string): string | null {
  const prefix = `${process.env.AWS_ENDPOINT_URL_S3}/${BUCKET}/`;
  return url.startsWith(prefix) ? url.slice(prefix.length) : null;
}
