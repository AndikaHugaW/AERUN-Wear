import { redirect } from "next/navigation";
import AuthForm from "@/components/store/AuthForm";
import { safeCustomerRedirect } from "@/lib/auth/constants";
import { getCurrentCustomer } from "@/lib/auth/customer-session";

export const metadata = { title: "Masuk | AERUN Wear", robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: { next?: string; reason?: string } }) {
  const next = safeCustomerRedirect(searchParams.next);
  if (await getCurrentCustomer()) redirect(next);

  const notice =
    searchParams.reason === "cart"
      ? "Masuk dulu untuk menambahkan produk ke keranjang. Setelah masuk, kamu kembali ke halaman produk tadi."
      : undefined;

  return <AuthForm mode="sign-in" next={next} notice={notice} />;
}
