import type { Category } from "@/db/schema";
import { cx } from "./ui";

const BG: Record<Category, string> = {
  comum: "bg-comum-photo",
  possivel: "bg-possivel-photo",
  rara: "bg-rara-photo",
};

/** Foto da criatura ou um bloco colorido de placeholder. */
export function CreaturePhoto({
  creature,
  className,
  label = true,
  width,
  fit = "cover",
}: {
  creature: { id: number; commonName: string; category: Category; photoVersion: number; hasPhoto: boolean };
  className?: string;
  label?: boolean;
  /** Miniatura: 240, 480 ou 960 px de largura. Sem valor, a foto original. */
  width?: 240 | 480 | 960;
  /** "contain" mostra a foto inteira, sem cortar. */
  fit?: "cover" | "contain";
}) {
  if (creature.hasPhoto) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl(creature, width)}
        alt={`Foto: ${creature.commonName}`}
        className={cx(fit === "contain" ? "object-contain" : "object-cover", BG[creature.category], className)}
        loading="lazy"
      />
    );
  }
  return (
    <div
      className={cx("flex items-center justify-center text-sm text-on-surface-variant", BG[creature.category], className)}
      role="img"
      aria-label={`Sem foto: ${creature.commonName}`}
    >
      {label ? "Foto" : null}
    </div>
  );
}

export function photoUrl(c: { id: number; photoVersion: number }, width?: number) {
  return `/foto/${c.id}?v=${c.photoVersion}${width ? `&w=${width}` : ""}`;
}
