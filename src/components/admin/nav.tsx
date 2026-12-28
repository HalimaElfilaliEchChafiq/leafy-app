"use client";

import { BookOpen, LogOut, Package, ReceiptText, Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/server/admin-actions";

const LINKS = [
  { href: "/admin/orders", label: "Orders", icon: ReceiptText },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/guide", label: "Guide", icon: BookOpen },
];
const ITEM =
  "flex min-h-11 items-center gap-3 px-2.5 text-sm md:px-3 transition-colors hover:text-gold aria-[current=page]:bg-leaf aria-[current=page]:font-bold";

export function AdminNav() {
  const path = usePathname();
  return (
    <div className="on-dark flex items-center bg-forest px-2 py-3 text-ivory md:sticky md:top-0 md:h-svh md:flex-col md:items-stretch md:px-4 md:py-8">
      <p className="px-2.5 font-display text-lg tracking-[0.2em] text-gold max-sm:hidden md:mb-8 md:px-3">
        LEAFY
      </p>
      <nav aria-label="Admin" className="flex md:flex-col">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path.startsWith(href) ? "page" : undefined}
            className={ITEM}
          >
            <Icon aria-hidden strokeWidth={1.5} className="size-4.5 max-sm:hidden" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="flex max-md:ms-auto md:mt-auto md:flex-col">
        <Link href="/" className={ITEM} aria-label="Open the store">
          <Store aria-hidden strokeWidth={1.5} className="size-4.5" />
          <span className="max-md:hidden">Open the store</span>
        </Link>
        <form action={logoutAction}>
          <button type="submit" className={`${ITEM} w-full`} aria-label="Sign out">
            <LogOut aria-hidden strokeWidth={1.5} className="size-4.5" />
            <span className="max-md:hidden">Sign out</span>
          </button>
        </form>
      </div>
    </div>
  );
}
