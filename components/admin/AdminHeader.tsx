"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAdmin } from "@/components/admin/AdminShell";
import { RANGES, type RangeKey } from "@/lib/admin/ranges";

export default function AdminHeader({ range }: { range: RangeKey }) {
  const admin = useAdmin();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between gap-4">
        <form action="/admin/orders" className="flex-1 max-w-md relative">
          <input
            type="search"
            name="q"
            aria-label="Search orders"
            placeholder="Search orders..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <svg
            className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </form>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <span className="text-white font-medium text-sm">
                {(admin.name || admin.email).charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="hidden md:block">
              <div className="text-sm font-medium text-gray-900">{admin.name}</div>
              <div className="text-xs text-gray-600">{admin.email}</div>
            </div>
          </div>

          <select
            aria-label="Time range"
            value={range}
            onChange={(e) => router.push(`${pathname}?range=${e.target.value}`)}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          >
            {Object.entries(RANGES).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
