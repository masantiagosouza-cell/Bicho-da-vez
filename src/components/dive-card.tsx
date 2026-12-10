"use client";

import { useOptimistic, useState, useTransition } from "react";
import type { Category } from "@/db/schema";
import { CreaturePhoto } from "./creature-photo";
import { CategoryChip, Stars, cx } from "./ui";

export type CardCreature = {
  id: number;
  commonName: string;
  scientificName: string | null;
  category: Category;
  hasPhoto: boolean;
  photoVersion: number;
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
        <CreaturePhoto creature={creature} className="size-20 shrink-0 rounded-2xl" />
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
    </li>
  );
}
