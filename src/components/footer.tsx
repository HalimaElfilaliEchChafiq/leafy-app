"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      ["All oils", "/shop"],
      ["Blend builder", "/blend"],
      ["Find your oil", "/quiz"],
    ],
  },
  {
    title: "Help",
    links: [
      ["Ask the advisor", "/advisor"],
      ["Delivery and returns", "/delivery"],
      ["Using oils with care", "/guide/en/section-4"],
    ],
  },
] as const;

export function Footer({ instagram }: { instagram: string }) {
  if (usePathname().startsWith("/admin")) return null;
  return (
    <footer className="on-dark mt-auto bg-forest text-mist">
      <div className="shell grid gap-10 py-14 md:grid-cols-[2fr_1fr_1fr] md:py-20">
        <div>
          <p className="font-script text-2xl text-ivory">From soil to oil</p>
          <p className="mt-3 max-w-sm text-sm">
            Oils and blends from Fès, Morocco. For external cosmetic use. They do not replace
            medical advice.
          </p>
          <a
            href={`https://www.instagram.com/${instagram}/`}
            rel="noreferrer"
            className="mt-5 inline-block text-sm text-ivory underline decoration-moss underline-offset-4 hover:decoration-gold"
          >
            Instagram: {instagram}
          </a>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="font-sans text-sm font-bold text-ivory">{column.title}</h2>
            <ul className="mt-3 space-y-1 text-sm">
              {column.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="inline-block py-1 hover:text-gold">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-moss/60">
        <p className="shell py-5 text-xs">LEAFY, Fès. Product pictures are 3D renders.</p>
      </div>
    </footer>
  );
}
