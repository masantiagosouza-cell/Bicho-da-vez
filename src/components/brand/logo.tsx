import { cx } from "@/components/ui";

/** Ícone do app: tartaruga no visor de foto (imagem em public/brand/logo.webp). */
export function LogoIcon({ size = 32, className }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/logo.webp" alt="" width={size} height={size} className={cx("shrink-0", className)} draggable={false} />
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
      <LogoIcon size={icon} />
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
