import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/nav";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="grid flex-1 content-start md:grid-cols-[13rem_1fr] md:content-stretch">
      <div className="bg-forest">
        <AdminNav />
      </div>
      <div className="min-w-0 bg-paper px-5 py-6 md:px-10 md:py-9">{children}</div>
    </div>
  );
}
