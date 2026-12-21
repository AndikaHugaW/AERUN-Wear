// Dipakai juga oleh middleware (edge runtime), jadi file ini tidak boleh mengimpor modul Node.

export const ADMIN_SESSION_COOKIE = "aerun_admin_session";
export const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari
export const ADMIN_SIGN_IN_PATH = "/admin/sign-in";
export const ADMIN_HOME_PATH = "/admin/dashboard";
export const MIN_ADMIN_PASSWORD_LENGTH = 12;

export const CUSTOMER_SESSION_COOKIE = "aerun_session";
export const CUSTOMER_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari
export const SIGN_IN_PATH = "/sign-in";
export const SIGN_UP_PATH = "/sign-up";
export const MIN_CUSTOMER_PASSWORD_LENGTH = 8;

/** Alamat halaman masuk yang kembali ke `next` setelah berhasil. */
export function signInHref(next: string): string {
  return `${SIGN_IN_PATH}?next=${encodeURIComponent(next)}`;
}

/** Hanya izinkan redirect ke path di situs ini (cegah open redirect). */
export function safeCustomerRedirect(target: unknown): string {
  return typeof target === "string" && /^\/(?!\/)[\w\-./?=&%]*$/.test(target) ? target : "/";
}

/** Hanya izinkan redirect balik ke halaman admin internal (cegah open redirect). */
export function safeAdminRedirect(target: unknown): string {
  if (
    typeof target === "string" &&
    target.startsWith("/admin") &&
    !target.startsWith("//") &&
    !target.startsWith(ADMIN_SIGN_IN_PATH)
  ) {
    return target;
  }
  return ADMIN_HOME_PATH;
}
