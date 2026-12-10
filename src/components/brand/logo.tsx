import { cx } from "@/components/ui";

export const BRAND_NAVY = "#0B1D2C";

/** Ícone do app: visor de foto com o peixe-anjo. Desenhado em 100×100. */
export function LogoIcon({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={cx("shrink-0", className)} aria-hidden="true">
      <rect width="100" height="100" rx="22" fill={BRAND_NAVY} />
      <g fill="none" stroke="#8ECDF2" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 37 V27 A5 5 0 0 1 26 22 H35" />
        <path d="M65 22 H74 A5 5 0 0 1 79 27 V37" />
        <path d="M21 63 V73 A5 5 0 0 0 26 78 H35" />
        <path d="M79 63 V73 A5 5 0 0 1 74 78 H65" />
      </g>
      <path d="M38 47 L59 26 L56.5 73 Z" fill="#CFDAE4" />
      <path
        d="M29.5 50 C29.5 41 36 36.5 44 36.5 C52 36.5 58.5 43 62 50 C58.5 57 52 63.5 44 63.5 C36 63.5 29.5 59 29.5 50 Z"
        fill="#FFFFFF"
      />
      <path
        d="M43.5 37.5 C47 43 47 57 43.5 62.5 M50.5 39 C53.5 45 53.5 55 50.5 61"
        fill="none"
        stroke="#BFC8D1"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M61 50 L73 40.5 L68.5 50 L73 59.5 Z" fill="#FFFFFF" />
      <circle cx="36.5" cy="47.5" r="2.6" fill={BRAND_NAVY} />
    </svg>
  );
}

/** Nome em Outfit seminegrito, caixa baixa. */
export function Wordmark({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <span
      className={cx(
        "font-brand font-semibold lowercase leading-none tracking-[-0.01em] whitespace-nowrap",
        dark ? "text-white" : "text-brand-navy",
        className,
      )}
    >
      bicho da vez
    </span>
  );
}

/** Logo horizontal: ícone + nome. */
export function Logo({ icon = 32, text = "text-xl", dark, className }: { icon?: number; text?: string; dark?: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)} role="img" aria-label="Bicho da Vez">
      <LogoIcon size={icon} />
      <Wordmark className={text} dark={dark} />
    </span>
  );
}

/** Logo empilhado, para telas iniciais. */
export function LogoStacked({ icon = 96, text = "text-4xl", dark, className }: { icon?: number; text?: string; dark?: boolean; className?: string }) {
  return (
    <span className={cx("flex flex-col items-center gap-4", className)} role="img" aria-label="Bicho da Vez">
      <LogoIcon size={icon} className="drop-shadow-[0_6px_16px_rgb(11_29_44/0.25)]" />
      <Wordmark className={text} dark={dark} />
    </span>
  );
}

/** Barra do topo com a versão pequena do logo à esquerda. */
export function TopBar({ href, children }: { href?: string; children?: React.ReactNode }) {
  const logo = <Logo icon={30} text="text-[1.15rem]" />;
  return (
    <div className="mx-auto flex h-14 w-full max-w-lg items-center justify-between gap-3 px-4">
      {href ? (
        <a href={href} className="-mx-1 rounded-xl px-1 py-1 focus-visible:outline-3 focus-visible:outline-primary">
          {logo}
        </a>
      ) : (
        logo
      )}
      {children}
    </div>
  );
}
