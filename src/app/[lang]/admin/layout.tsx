import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin-nav";
import { getLocale } from "@/i18n/server";
import { OWN_SIDE, requireDesk } from "@/lib/auth";
import { one } from "@/lib/db";
import { todayInJakarta } from "@/lib/format";
import { privateMeta } from "@/lib/seo";
import "@/app/styles/admin.css";

export const generateMetadata = () => privateMeta({ id: "Admin", en: "Admin" });

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { demo } = await requireDesk((await getLocale()).lang);
  const waiting = await one<{ unread: number; asked: number }>(
    `SELECT (SELECT COUNT(*) FROM messages WHERE read_at IS NULL AND demo IS ?) AS unread, (SELECT COUNT(*) FROM quotes WHERE status = 'menunggu' AND depart_on > ? AND ${OWN_SIDE}) AS asked`, [demo, todayInJakarta(), demo],
  );
  return (
    <div className="admin min-h-[calc(100svh-var(--bar))] bg-mist">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 pt-5 pb-20 lg:grid-cols-[14rem_minmax(0,1fr)] lg:pt-10">
        <AdminNav unread={waiting!.unread} asked={waiting!.asked} />
        <div>{children}</div>
      </div>
    </div>
  );
}
