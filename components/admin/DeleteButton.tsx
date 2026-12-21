"use client";

import { useState } from "react";
import type { ActionResult } from "@/lib/admin/result";

/** Tombol hapus dengan konfirmasi. `action` adalah Server Action. */
export default function DeleteButton({
  id,
  action,
  confirmText,
  className,
}: {
  id: string;
  action: (id: string) => Promise<ActionResult>;
  confirmText: string;
  className: string;
}) {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    if (!confirm(confirmText)) return;
    setBusy(true);
    try {
      const result = await action(id);
      if (!result.ok) alert(result.error);
    } catch {
      alert("Could not reach the server. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <button type="button" onClick={handleClick} disabled={busy} className={`${className} disabled:opacity-50`}>
      {busy ? "Deleting..." : "Delete"}
    </button>
  );
}
