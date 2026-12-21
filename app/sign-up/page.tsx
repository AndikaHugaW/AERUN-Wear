import { redirect } from "next/navigation";
import AuthForm from "@/components/store/AuthForm";
import { safeCustomerRedirect } from "@/lib/auth/constants";
import { getCurrentCustomer } from "@/lib/auth/customer-session";

export const metadata = { title: "Daftar | AERUN Wear", robots: { index: false } };

export default async function SignUpPage({ searchParams }: { searchParams: { next?: string } }) {
  const next = safeCustomerRedirect(searchParams.next);
  if (await getCurrentCustomer()) redirect(next);

  return <AuthForm mode="sign-up" next={next} />;
}
