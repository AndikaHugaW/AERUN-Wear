import AdminShell from "@/components/admin/AdminShell";
import { countOpenOrders } from "@/lib/admin/orders";
import { requireAdmin } from "@/lib/auth/session";

// Semua halaman di route group ini hanya untuk admin. Sesi diverifikasi di server
// pada setiap request; middleware hanya memeriksa keberadaan cookie.
export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const openOrders = await countOpenOrders();
  return (
    <AdminShell admin={{ name: admin.name, email: admin.email }} openOrders={openOrders}>
      {children}
    </AdminShell>
  );
}
