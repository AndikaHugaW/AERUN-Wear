import { requireCustomer } from "@/lib/auth/customer-session";

export default async function CartLayout({ children }: { children: React.ReactNode }) {
  await requireCustomer("/cart");
  return children;
}
