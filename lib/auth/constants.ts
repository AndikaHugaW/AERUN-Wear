// Dipakai juga oleh middleware (edge runtime), jadi file ini tidak boleh mengimpor modul Node.

export const ADMIN_SESSION_COOKIE = "aerun_admin_session";
export const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari
export const ADMIN_SIGN_IN_PATH = "/admin/sign-in";
export const ADMIN_HOME_PATH = "/admin/dashboard";
export const MIN_ADMIN_PASSWORD_LENGTH = 12;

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
