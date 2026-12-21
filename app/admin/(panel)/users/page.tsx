import { asc } from "drizzle-orm";
import { formatDate, formatDateTime } from "@/lib/admin/dates";
import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { adminUsers } from "@/lib/db/schema";

const COLUMNS = ["Name", "Email", "Last sign-in", "Added"];

export default async function AdminUsers() {
  const current = await requireAdmin();
  const admins = await getDb()
    .select({
      id: adminUsers.id,
      name: adminUsers.name,
      email: adminUsers.email,
      lastLoginAt: adminUsers.lastLoginAt,
      createdAt: adminUsers.createdAt,
    })
    .from(adminUsers)
    .orderBy(asc(adminUsers.createdAt));

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-medium text-gray-900 mb-2">Admin Accounts</h1>
          <p className="text-gray-900">
            This list shows admins only; customer accounts are separate. To add an admin or reset a password, run{" "}
            <code className="px-1.5 py-0.5 bg-gray-200 rounded text-sm">npm run admin:create</code> in the project
            folder.
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                {COLUMNS.map((c) => (
                  <th
                    key={c}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider"
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {admins.map((a) => (
                <tr key={a.id}>
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                    {a.name}
                    {a.id === current.id && <span className="ml-2 font-normal text-gray-600">(you)</span>}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">{a.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                    {a.lastLoginAt ? formatDateTime(a.lastLoginAt) : "Never"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">{formatDate(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
