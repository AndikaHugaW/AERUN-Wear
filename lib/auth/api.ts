import "server-only";
import { NextResponse } from "next/server";
import { getCurrentAdmin } from "./session";

/**
 * Guard untuk route handler admin. Contoh:
 *   const denied = await denyUnlessAdmin();
 *   if (denied) return denied;
 */
export async function denyUnlessAdmin(): Promise<NextResponse | null> {
  const admin = await getCurrentAdmin();
  if (admin) return null;
  return NextResponse.json(
    { error: { message: "Unauthorized", code: "UNAUTHORIZED" } },
    { status: 401 },
  );
}
