"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { CartLine } from "@/core/cart";
import { useCart } from "./cart";
import { Button } from "./ui";

type Props = {
  line: CartLine;
  disabled?: boolean;
  label?: string;
  tone?: "solid" | "line" | "gold";
  className?: string;
};

export function AddToCart({
  line,
  disabled,
  label = "Add to cart",
  tone = "solid",
  className = "",
}: Props) {
  const cart = useCart();
  const [added, setAdded] = useState(false);
  return (
    <div className={className}>
      <Button
        tone={tone}
        disabled={disabled}
        className="w-full"
        onClick={() => {
          cart.add(line);
          setAdded(true);
        }}
      >
        {label}
      </Button>
      <p role="status" className="mt-2 min-h-6 text-sm text-success">
        {added && (
          <span className="flex items-center gap-1.5">
            <Check aria-hidden strokeWidth={1.75} className="size-4" />
            In your cart.
            <Link href="/cart" className="font-bold underline underline-offset-4">
              View the cart
            </Link>
          </span>
        )}
      </p>
    </div>
  );
}
