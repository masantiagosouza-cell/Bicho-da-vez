"use client";

import { useOptimistic, useState, useTransition } from "react";
import type { Category } from "@/db/schema";
import { CreaturePhoto } from "./creature-photo";
import { CreatureSheet } from "./creature-sheet";
import { Expand } from "./icons";
import { CategoryChip, Stars, cx } from "./ui";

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
        {/* Toda a carta (menos o "Visto?") abre a ficha com a foto grande e a descrição. */}
        <button
          type="button"
          onClick={() => setDetails(true)}
          aria-label={`Ver ficha de ${creature.commonName}`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="relative shrink-0">
            <CreaturePhoto creature={creature} width={240} className="size-20 rounded-2xl" />
            <span
              className="pointer-events-none absolute bottom-1 right-1 flex size-6 items-center justify-center rounded-full bg-white/90 text-on-surface"
              aria-hidden="true"
            >
              <Expand size={14} />
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <CategoryChip category={slot} />
              <Stars category={slot} size={18} />
            </span>
            <span className="mt-1 block text-xl leading-tight">{creature.commonName}</span>
            {creature.scientificName && (
              <span className="block truncate text-[0.95rem] italic text-on-surface-variant">{creature.scientificName}</span>
            )}
          </span>
        </button>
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
      {error && !details && (
        <p role="alert" className="mt-2 px-1 text-sm text-error">
          {error}
        </p>
      )}
      {details && (
        <CreatureSheet
          items={[{ ...creature, category: slot }]}
          index={0}
          onIndexChange={() => {}}
          onClose={() => setDetails(false)}
          isSeen={() => optimisticSeen}
          onToggle={() => toggle()}
          locked={locked}
          error={error}
        />
      )}
    </li>
  );
}
