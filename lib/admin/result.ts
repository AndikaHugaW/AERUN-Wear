/** Kesalahan yang aman ditampilkan ke admin. */
export class AdminError extends Error {}

export type ActionResult = { ok: true } | { ok: false; error: string };

/** Menjalankan perubahan data dan mengubah error menjadi pesan untuk form. */
export async function toResult(label: string, fn: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await fn();
    return { ok: true };
  } catch (error) {
    if (error instanceof AdminError) return { ok: false, error: error.message };
    console.error(`${label} failed:`, error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
