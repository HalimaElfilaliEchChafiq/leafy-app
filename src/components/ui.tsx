import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const BUTTON =
  "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-sm px-6 py-2.5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50";
const TONES = {
  solid: "bg-forest text-ivory hover:bg-leaf",
  gold: "bg-gold text-forest hover:bg-ivory",
  line: "border border-forest text-forest hover:bg-forest hover:text-ivory",
  onDark: "border border-mist text-ivory hover:border-gold hover:text-gold",
} as const;
type Tone = keyof typeof TONES;

export function Button({
  tone = "solid",
  className = "",
  ...props
}: ComponentProps<"button"> & { tone?: Tone }) {
  return <button type="button" {...props} className={`${BUTTON} ${TONES[tone]} ${className}`} />;
}

export function ButtonLink({
  tone = "solid",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { tone?: Tone }) {
  return <Link {...props} className={`${BUTTON} ${TONES[tone]} ${className}`} />;
}

export function TextLink({ className = "", ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={`underline decoration-line underline-offset-4 transition-colors hover:decoration-current ${className}`}
    />
  );
}

/** The place where the guide speaks about safety. Always the same look. */
export function CheckStrip({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`border-s-4 border-warning-line bg-warning-ground px-5 py-4 text-ink ${className}`}
    >
      <p className="text-sm font-bold text-warning">{title}</p>
      <div className="mt-1.5 text-sm">{children}</div>
    </div>
  );
}

export function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="shell pt-10 pb-8 md:pt-14 md:pb-10">
      <h1 className="max-w-4xl text-2xl md:text-[3.5rem]">{title}</h1>
      {children && <div className="mt-4 max-w-2xl text-soft">{children}</div>}
    </div>
  );
}
