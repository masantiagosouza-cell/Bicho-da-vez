import type { Creature } from "@/db/schema";
import { CATEGORIES, CATEGORY_PLURAL, SLOT_POINTS } from "@/lib/game";
import { DiveCard } from "./dive-card";
import { Stars } from "./ui";

/**
 * Modo "viagem toda": todos os bichos da viagem, agrupados por categoria,
 * cada um com o botão "Visto?". `toggle` devolve a Server Action de um bicho.
 */
export function CreatureChecklist({
  creatures,
  marked,
  locked,
  toggle,
  compact = false,
}: {
  creatures: Creature[];
  marked: Set<number>;
  locked: boolean;
  toggle: (creatureId: number) => (seen: boolean) => Promise<{ error?: string }>;
  /** Títulos menores (painel do staff). */
  compact?: boolean;
}) {
  return (
    <>
      {CATEGORIES.map((cat) => {
        const list = creatures.filter((c) => c.category === cat);
        if (list.length === 0) return null;
        const seen = list.filter((c) => marked.has(c.id)).length;
        const pts = SLOT_POINTS[cat];
        return (
          <section key={cat} className={compact ? "mt-5" : "mt-7"} aria-labelledby={`cat-${cat}`}>
            <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
              <h2 id={`cat-${cat}`} className={compact ? "flex items-center gap-2 font-medium" : "flex items-center gap-2 text-xl font-medium"}>
                {cat === "comum" ? "Comuns" : cat === "possivel" ? "Possíveis" : "Raros"}
                <Stars category={cat} size={compact ? 14 : 16} />
              </h2>
              <p className="shrink-0 text-sm text-on-surface-variant">
                {seen} de {list.length} · {pts} {pts === 1 ? "ponto" : "pontos"} cada
              </p>
            </div>
            <ul className={compact ? "flex flex-col gap-2" : "flex flex-col gap-3"} aria-label={`${list.length} ${CATEGORY_PLURAL[cat]}`}>
              {list.map((c) => (
                <DiveCard
                  key={c.id}
                  slot={cat}
                  creature={c}
                  seen={marked.has(c.id)}
                  locked={locked}
                  onToggle={toggle(c.id)}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
