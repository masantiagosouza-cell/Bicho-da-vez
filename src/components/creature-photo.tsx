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
}: {
  creature: { id: number; commonName: string; category: Category; photoVersion: number; hasPhoto: boolean; cropX?: number; cropY?: number };
  className?: string;
  label?: boolean;
}) {
  if (creature.hasPhoto) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl(creature)}
        alt={`Foto: ${creature.commonName}`}
        className={cx("object-cover", BG[creature.category], className)}
        loading="lazy"
        style={{ objectPosition: `${(creature.cropX ?? 0.5) * 100}% ${(creature.cropY ?? 0.5) * 100}%` }}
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

export function photoUrl(c: { id: number; photoVersion: number }) {
  return `/foto/${c.id}?v=${c.photoVersion}`;
}
