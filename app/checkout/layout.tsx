import { requireCustomer } from "@/lib/auth/customer-session";

export default async function CheckoutLayout({ children }: { children: React.ReactNode }) {
  await requireCustomer("/checkout");
  return children;
}
