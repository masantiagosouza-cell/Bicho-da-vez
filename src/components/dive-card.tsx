"use client";

import { useOptimistic, useState, useTransition } from "react";
import type { Category } from "@/db/schema";
import { CreaturePhoto } from "./creature-photo";
import { Sheet } from "./sheet";
import { Expand } from "./icons";
import { Button, CategoryChip, Stars, cx } from "./ui";

export type CardCreature = {
  id: number;
  commonName: string;
  scientificName: string | null;
  category: Category;
  hasPhoto: boolean;
  photoVersion: number;
  /** "Sobre o bicho" */
  tip?: string | null;
};

/**
 * Carta do mergulho no app, com o botão "Visto?" / "Visto!".
 * `onToggle` é uma Server Action (do participante ou do master).
 */
export function DiveCard({
  slot,
  creature,
  seen,
  locked,
  onToggle,
}: {
  slot: Category;
  creature: CardCreature;
  seen: boolean;
  locked: boolean;
  onToggle: (seen: boolean) => Promise<{ error?: string }>;
}) {
  const [optimisticSeen, setOptimisticSeen] = useOptimistic(seen);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState(false);
  const [, start] = useTransition();

  function toggle() {
    const next = !optimisticSeen;
    setError(null);
    start(async () => {
      setOptimisticSeen(next);
      const res = await onToggle(next);
      if (res.error) setError(res.error);
    });
  }

  return (
    <li
      className={cx(
        "rounded-3xl bg-surface-card p-3",
        slot === "rara" ? "border-2 border-rara-border" : "border border-outline-variant/70",
      )}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setDetails(true)}
          aria-label={`Ampliar foto de ${creature.commonName}`}
          className="relative shrink-0 rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <CreaturePhoto creature={creature} className="size-20 rounded-2xl" />
          <span
            className="pointer-events-none absolute bottom-1 right-1 flex size-6 items-center justify-center rounded-full bg-white/90 text-on-surface"
            aria-hidden="true"
          >
            <Expand size={14} />
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <CategoryChip category={slot} />
            <Stars category={slot} size={18} />
          </div>
          <h3 className="mt-1 text-xl leading-tight">{creature.commonName}</h3>
          {creature.scientificName && (
            <p className="truncate text-[0.95rem] italic text-on-surface-variant">{creature.scientificName}</p>
          )}
        </div>
        <button
          type="button"
          onClick={toggle}
          disabled={locked}
          aria-pressed={optimisticSeen}
          aria-label={`${creature.commonName}: ${optimisticSeen ? "marcado como visto" : "não marcado"}`}
          className={cx(
            "min-h-12 shrink-0 rounded-full px-3.5 text-lg font-medium",
            "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary",
            optimisticSeen ? "bg-primary text-on-primary" : "border border-outline text-primary",
            locked && "opacity-60",
          )}
        >
          {optimisticSeen ? "Visto!" : "Visto?"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 px-1 text-sm text-error">
          {error}
        </p>
      )}
      <Sheet
        open={details}
        onClose={() => setDetails(false)}
        title={creature.commonName}
        labelledBy={`det-${slot}-${creature.id}`}
      >
        <div className="-mx-6 -mt-1 min-h-0 flex-1 overflow-y-auto px-6">
          {creature.scientificName && <p className="italic text-on-surface-variant">{creature.scientificName}</p>}
          <div className="relative mt-3">
            <CreaturePhoto creature={creature} className="aspect-[4/3] w-full rounded-2xl" />
            <span className="absolute left-3 top-3">
              <CategoryChip category={slot} />
            </span>
            <span className="absolute right-3 top-3 rounded-full bg-white px-2 py-1">
              <Stars category={slot} size={18} />
            </span>
          </div>
          {creature.tip && <p className="mt-4 text-lg leading-relaxed">{creature.tip}</p>}
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="tonal" onClick={() => setDetails(false)}>
            Fechar
          </Button>
        </div>
      </Sheet>
    </li>
  );
}
