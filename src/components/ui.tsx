import Link from "next/link";
import type { Category } from "@/db/schema";
import { CATEGORY_LABEL, SLOT_POINTS } from "@/lib/game";
import { ChevronLeft, StarFilled } from "./icons";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

type Variant = "filled" | "tonal" | "outlined" | "text" | "danger";

const VARIANTS: Record<Variant, string> = {
  filled: "bg-primary text-on-primary hover:brightness-110",
  tonal: "bg-primary-container text-on-primary-container hover:brightness-95",
  outlined: "border border-outline text-primary bg-transparent hover:bg-primary/5",
  text: "text-primary hover:bg-primary/5",
  danger: "bg-error text-on-error hover:brightness-110",
};

export function buttonClass(variant: Variant = "filled", extra?: string) {
  return cx(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-medium",
    "transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary",
    "disabled:opacity-50 disabled:pointer-events-none",
    VARIANTS[variant],
    extra,
  );
}

export function Button({
  variant = "filled",
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...rest} />;
}

export function CategoryChip({ category, className }: { category: Category; className?: string }) {
  const color = {
    comum: "bg-comum-bg text-comum-fg",
    possivel: "bg-possivel-bg text-possivel-fg",
    rara: "bg-rara-bg text-rara-fg",
  }[category];
  return (
    <span className={cx("inline-flex items-center rounded-lg px-2.5 py-0.5 text-sm font-medium", color, className)}>
      {CATEGORY_LABEL[category]}
    </span>
  );
}

export function Stars({ category, size = 20 }: { category: Category; size?: number }) {
  const n = SLOT_POINTS[category];
  return (
    <span className="inline-flex items-center gap-0.5 text-star" role="img" aria-label={`${n} ${n === 1 ? "ponto" : "pontos"}`}>
      {Array.from({ length: n }, (_, i) => (
        <StarFilled key={i} size={size} />
      ))}
    </span>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-base font-medium text-primary hover:bg-primary/5"
    >
      <ChevronLeft size={22} />
      {label}
    </Link>
  );
}

export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <main className={cx("mx-auto w-full max-w-lg px-5 pb-10 pt-6", className)}>{children}</main>;
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cx("rounded-3xl border border-outline-variant/70 bg-surface-card", className)}>{children}</div>
  );
}

export function StatusChip({ status }: { status: "aberta" | "encerrada" }) {
  return status === "aberta" ? (
    <span className="rounded-lg bg-success-container px-3 py-1 text-sm font-medium text-on-success-container">Aberta</span>
  ) : (
    <span className="rounded-lg bg-surface-container-high px-3 py-1 text-sm font-medium text-on-surface-variant">
      Encerrada
    </span>
  );
}
