import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE, ADMIN_SIGN_IN_PATH } from "@/lib/auth/constants";

// Lapisan pertama saja: arahkan ke halaman login jika cookie sesi tidak ada.
// Validasi sesi yang sebenarnya dilakukan di server oleh requireAdmin() / denyUnlessAdmin().
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === ADMIN_SIGN_IN_PATH || request.cookies.has(ADMIN_SESSION_COOKIE)) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = ADMIN_SIGN_IN_PATH;
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin/:path*"],
};
