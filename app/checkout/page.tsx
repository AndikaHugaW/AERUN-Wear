import CheckoutForm from "@/components/store/CheckoutForm";
import { requireCustomer } from "@/lib/auth/customer-session";

export const metadata = { title: "Checkout | AERUN Wear", robots: { index: false } };

export default async function CheckoutPage() {
  const customer = await requireCustomer("/checkout");
  return <CheckoutForm name={customer.name} email={customer.email} />;
}
