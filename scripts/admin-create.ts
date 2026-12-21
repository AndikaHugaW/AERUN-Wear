/**
 * Membuat akun admin, atau mengganti password admin yang sudah ada.
 *
 *   npm run admin:create
 *   npm run admin:create -- --email admin@aerunwear.com --name "Nama Admin"
 *   npm run admin:create -- --email admin@aerunwear.com --reset-password
 *
 * Password diketik tersembunyi dan tidak pernah dicetak atau disimpan apa adanya.
 * Harus dijalankan di terminal interaktif (PowerShell, CMD, atau terminal VS Code).
 */
import { createInterface } from "node:readline/promises";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { MIN_ADMIN_PASSWORD_LENGTH } from "../lib/auth/constants";
import { hashPassword } from "../lib/auth/password";
import { createHttpDb } from "../lib/db/create";
import { adminSessions, adminUsers } from "../lib/db/schema";
import { loadLocalEnv } from "./load-env";

loadLocalEnv();

function argValue(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function ask(question: string, fallback?: string): Promise<string> {
  if (fallback) return fallback;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

/** Membaca input tanpa menampilkannya di layar. */
function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    process.stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let input = "";
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stdout.write("\n");
          resolve(input);
          return;
        }
        if (char === "\u0003") {
          // Ctrl+C
          stdin.setRawMode(false);
          process.stdout.write("\n");
          process.exit(130);
        }
        if (char === "\u007f" || char === "\b") {
          input = input.slice(0, -1);
        } else {
          input += char;
        }
      }
    };
    stdin.on("data", onData);
  });
}

async function askNewPassword(): Promise<string> {
  for (;;) {
    const password = await askHidden(`Password (min. ${MIN_ADMIN_PASSWORD_LENGTH} karakter): `);
    if (password.length < MIN_ADMIN_PASSWORD_LENGTH) {
      console.log(`Password terlalu pendek. Minimal ${MIN_ADMIN_PASSWORD_LENGTH} karakter.`);
      continue;
    }
    const confirm = await askHidden("Ulangi password: ");
    if (password !== confirm) {
      console.log("Password tidak sama. Coba lagi.");
      continue;
    }
    return password;
  }
}

async function main() {
  if (!process.stdin.isTTY) {
    throw new Error(
      "Perlu terminal interaktif untuk mengetik password. Jalankan di PowerShell, CMD, atau terminal VS Code " +
        "(di Git Bash: winpty npm run admin:create).",
    );
  }

  const resetPassword = process.argv.includes("--reset-password");
  const email = z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ message: "Format email tidak valid." }))
    .parse(await ask("Email admin: ", argValue("--email")));

  const db = createHttpDb();
  const [existing] = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, email))
    .limit(1);

  if (resetPassword) {
    if (!existing) throw new Error(`Admin ${email} tidak ditemukan.`);
    const passwordHash = await hashPassword(await askNewPassword());
    await db.update(adminUsers).set({ passwordHash }).where(eq(adminUsers.id, existing.id));
    // Keluarkan semua sesi lama setelah ganti password.
    await db.delete(adminSessions).where(eq(adminSessions.adminId, existing.id));
    console.log(`Password admin ${email} diganti. Semua sesi lama sudah dikeluarkan.`);
    return;
  }

  if (existing) {
    throw new Error(
      `Admin ${email} sudah ada. Untuk mengganti password: npm run admin:create -- --email ${email} --reset-password`,
    );
  }

  const name = z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(100)
    .parse(await ask("Nama admin: ", argValue("--name")));
  const passwordHash = await hashPassword(await askNewPassword());

  await db.insert(adminUsers).values({ email, name, passwordHash });
  console.log(`Admin ${email} dibuat. Login di /admin/sign-in.`);
}

main().catch((error: unknown) => {
  const message =
    error instanceof z.ZodError
      ? error.issues.map((i) => i.message).join(" ")
      : error instanceof Error
        ? error.message
        : String(error);
  console.error("Gagal:", message);
  process.exit(1);
});
