import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/session";
import { safeAdminRedirect } from "@/lib/auth/constants";
import SignInForm from "./SignInForm";

export const metadata = { title: "Admin Sign In", robots: { index: false } };

export default async function AdminSignInPage({
  searchParams,
}: {
  searchParams: { next?: string };
}) {
  const next = safeAdminRedirect(searchParams.next);

  // Sudah login: langsung ke tujuan.
  if (await getCurrentAdmin()) redirect(next);

  return <SignInForm next={next} />;
}
