"use client";

import { Menu, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { useCart } from "./cart";

const LINKS = [
  { href: "/shop", label: "Oils" },
  { href: "/blend", label: "Blend builder" },
  { href: "/quiz", label: "Find your oil" },
  { href: "/advisor", label: "Ask the advisor" },
];

function CartLink() {
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="relative grid size-11 place-items-center hover:text-gold"
    >
      <ShoppingBag aria-hidden strokeWidth={1.5} className="size-6" />
      {count > 0 && (
        <span className="absolute top-0 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-xs font-bold text-forest tabular-nums">
          {count}
        </span>
      )}
    </Link>
  );
}

export function Header({ demo }: { demo: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  if (path.startsWith("/admin")) return null;
  const current = (href: string) => (path.startsWith(href) ? ("page" as const) : undefined);
  return (
    <header className="on-dark sticky top-0 z-30 bg-forest text-ivory">
      {demo && (
        <p className="border-b border-moss/60 px-4 py-1.5 text-center text-xs text-mist">
          Demonstration store: orders are not processed.
        </p>
      )}
      <div className="shell flex h-16 items-center justify-between">
        <Link href="/" translate="no" className="font-display text-xl tracking-[0.2em] text-gold">
          LEAFY
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-9 text-sm md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={current(link.href)}
              className="border-b border-transparent py-1 transition-colors hover:text-gold aria-[current=page]:border-gold"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <CartLink />
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger
              aria-label="Open the menu"
              className="grid size-11 place-items-center md:hidden"
            >
              <Menu aria-hidden strokeWidth={1.5} className="size-6" />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Content
                aria-describedby={undefined}
                className="on-dark fixed inset-0 z-50 flex flex-col bg-forest p-5 text-ivory"
              >
                <div className="flex items-center justify-between">
                  <Dialog.Title className="text-xl tracking-[0.2em] text-gold">LEAFY</Dialog.Title>
                  <Dialog.Close
                    aria-label="Close the menu"
                    className="grid size-11 place-items-center"
                  >
                    <X aria-hidden strokeWidth={1.5} className="size-6" />
                  </Dialog.Close>
                </div>
                <nav aria-label="Main" className="mt-10 flex flex-col">
                  {LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="border-b border-moss/60 py-5 font-display text-xl"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
