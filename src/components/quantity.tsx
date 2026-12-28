"use client";

import { Minus, Plus } from "lucide-react";
import { MAX_QUANTITY } from "@/core/cart";

type Props = {
  value: number;
  onChange: (value: number) => void;
  label: string;
  min?: number;
  max?: number;
};

export function Quantity({ value, onChange, label, min = 1, max = MAX_QUANTITY }: Props) {
  const step =
    "grid size-11 place-items-center transition-colors hover:bg-sand disabled:opacity-40";
  return (
    <div
      role="group"
      aria-label={`Quantity, ${label}`}
      className="inline-flex items-center rounded-sm border border-soft bg-paper"
    >
      <button
        type="button"
        className={step}
        aria-label="One less"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus aria-hidden strokeWidth={1.5} className="size-4" />
      </button>
      <output className="w-8 text-center text-sm tabular-nums">{value}</output>
      <button
        type="button"
        className={step}
        aria-label="One more"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus aria-hidden strokeWidth={1.5} className="size-4" />
      </button>
    </div>
  );
}
