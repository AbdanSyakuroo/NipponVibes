import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin-nav";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const unread = (await one<{ n: number }>("SELECT COUNT(*) AS n FROM messages WHERE read_at IS NULL"))?.n ?? 0;
  return (
    <div className="admin min-h-[calc(100svh-var(--bar))] bg-mist">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 pt-5 pb-20 lg:grid-cols-[14rem_minmax(0,1fr)] lg:pt-10">
        <AdminNav unread={unread} />
        <div>{children}</div>
      </div>
    </div>
  );
}
