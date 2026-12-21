"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import type { Category } from "@/db/schema";
import { CATEGORIES, GROUPS, GROUP_LABEL } from "@/lib/game";
import { CreaturePhoto } from "./creature-photo";
import { CreatureSheet, type SheetCreature } from "./creature-sheet";
import { Check, Search } from "./icons";
import { CategoryChip, Stars, cx } from "./ui";

type Tab = "todos" | Category;
const TAB_LABEL: Record<Tab, string> = { todos: "Todos", comum: "Comuns", possivel: "Possíveis", rara: "Raros" };

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * Modo "viagem toda": grade de fotos com busca, abas por categoria, filtro
 * "Só os que faltam" e seções por tipo de animal. Tocar na foto abre a ficha.
 * `toggle` é uma Server Action (do participante ou do staff).
 */
export function CreatureBrowser({
  creatures,
  markedIds,
  locked,
  toggle,
}: {
  creatures: (SheetCreature & { group: NonNullable<SheetCreature["group"]> })[];
  markedIds: number[];
  locked: boolean;
  toggle: (creatureId: number, seen: boolean) => Promise<{ error?: string }>;
}) {
  const [tab, setTab] = useState<Tab>("todos");
  const [query, setQuery] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Ficha aberta: a lista fica congelada para o "Próximo" não pular ao marcar com o filtro ligado. */
  const [sheet, setSheet] = useState<{ ids: number[]; index: number } | null>(null);
  const [, start] = useTransition();
  const [optimistic, applyMark] = useOptimistic(markedIds, (cur: number[], a: { id: number; seen: boolean }) =>
    a.seen ? [...cur.filter((x) => x !== a.id), a.id] : cur.filter((x) => x !== a.id),
  );
  const marked = useMemo(() => new Set(optimistic), [optimistic]);

  function onToggle(id: number, seen: boolean) {
    setError(null);
    start(async () => {
      applyMark({ id, seen });
      const res = await toggle(id, seen);
      if (res.error) setError(res.error);
    });
  }

  const q = fold(query.trim());
  const visible = creatures.filter(
    (c) =>
      (tab === "todos" || c.category === tab) &&
      (!onlyMissing || !marked.has(c.id)) &&
      (!q || fold(c.commonName).includes(q) || (c.scientificName && fold(c.scientificName).includes(q))),
  );
  const sections = GROUPS.map((g) => ({ group: g, items: visible.filter((c) => c.group === g) })).filter(
    (s) => s.items.length > 0,
  );
  const ordered = sections.flatMap((s) => s.items);
  const byId = new Map(creatures.map((c) => [c.id, c]));
  const count = (t: Tab) => {
    const list = creatures.filter((c) => t === "todos" || c.category === t);
    return `${list.filter((c) => marked.has(c.id)).length}/${list.length}`;
  };

  return (
    <div>
      <div className="sticky top-0 z-[5] -mx-4 bg-surface px-4 pb-3 pt-3">
        <label className="flex h-12 items-center gap-3 rounded-full bg-surface-container px-4 focus-within:outline-2 focus-within:outline-primary">
          <Search size={22} className="shrink-0 text-on-surface-variant" />
          <span className="sr-only">Buscar bicho</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar bicho"
            className="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-on-surface-variant"
          />
        </label>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Categoria">
          {(["todos", ...CATEGORIES] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              aria-pressed={tab === t}
              className={cx(
                "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 font-medium",
                tab === t
                  ? "bg-primary-container text-on-primary-container"
                  : "border border-outline-variant text-on-surface-variant",
              )}
            >
              {tab === t && <Check size={18} />}
              {TAB_LABEL[t]}
              <span className="font-normal opacity-80">{count(t)}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOnlyMissing((v) => !v)}
            aria-pressed={onlyMissing}
            className={cx(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 font-medium",
              onlyMissing
                ? "bg-primary-container text-on-primary-container"
                : "border border-outline-variant text-on-surface-variant",
            )}
          >
            {onlyMissing && <Check size={18} />}
            Só os que faltam
          </button>
        </div>
      </div>

      {error && !sheet && (
        <p role="alert" className="mt-2 rounded-2xl border border-error/40 bg-surface-card px-4 py-3 text-error">
          {error}
        </p>
      )}

      {sections.length === 0 && (
        <p className="mt-6 rounded-3xl bg-surface-container px-6 py-8 text-center text-on-surface-variant">
          {q
            ? `Nenhum bicho com “${query.trim()}”.`
            : onlyMissing
              ? "Você já marcou todos os bichos desta lista."
              : "Nenhum bicho nesta categoria."}
        </p>
      )}

      {sections.map(({ group, items }) => (
        <section key={group} className="mt-4" aria-labelledby={`grupo-${group}`}>
          <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
            <h2 id={`grupo-${group}`} className="text-xl font-medium">
              {GROUP_LABEL[group]}
            </h2>
            <span className="text-sm text-on-surface-variant">
              {items.filter((c) => marked.has(c.id)).length} de {items.length}
            </span>
          </div>
          <ul className="grid grid-cols-2 gap-3">
            {items.map((c) => (
              <Tile
                key={c.id}
                creature={c}
                seen={marked.has(c.id)}
                locked={locked}
                onOpen={() => setSheet({ ids: ordered.map((x) => x.id), index: ordered.indexOf(c) })}
                onToggle={() => onToggle(c.id, !marked.has(c.id))}
              />
            ))}
          </ul>
        </section>
      ))}

      {sheet && (
        <CreatureSheet
          items={sheet.ids.map((id) => byId.get(id)!).filter(Boolean)}
          index={sheet.index}
          onIndexChange={(index) => setSheet({ ...sheet, index })}
          onClose={() => setSheet(null)}
          isSeen={(id) => marked.has(id)}
          onToggle={onToggle}
          locked={locked}
          error={error}
        />
      )}
    </div>
  );
}

function Tile({
  creature: c,
  seen,
  locked,
  onOpen,
  onToggle,
}: {
  creature: SheetCreature;
  seen: boolean;
  locked: boolean;
  onOpen: () => void;
  onToggle: () => void;
}) {
  return (
    <li
      className={cx(
        "relative overflow-hidden rounded-3xl bg-surface-card",
        seen
          ? "border-2 border-primary"
          : c.category === "rara"
            ? "border-2 border-rara-border"
            : "border border-outline-variant/70",
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Ver ficha de ${c.commonName}`}
        className="block w-full text-left focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-primary"
      >
        <CreaturePhoto creature={c} width={480} className="aspect-square w-full" />
        <span className="absolute left-2 top-2">
          <CategoryChip category={c.category} className="shadow-sm" />
        </span>
        <span className="block px-3 pb-3 pt-2">
          <span className="line-clamp-2 text-lg font-medium leading-tight">{c.commonName}</span>
          <span className="mt-1 block">
            <Stars category={c.category} size={16} />
          </span>
        </span>
      </button>
      {/* Camada do tamanho da foto, só para posicionar o "Visto?" no canto dela. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
      <button
        type="button"
        onClick={onToggle}
        disabled={locked}
        aria-pressed={seen}
        aria-label={`${c.commonName}: ${seen ? "marcado como visto" : "não marcado"}`}
        className={cx(
          "pointer-events-auto absolute bottom-2 right-2 min-h-11 rounded-full px-4 text-base font-medium shadow-md",
          "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary",
          seen ? "bg-primary text-on-primary" : "bg-surface-card text-primary",
          locked && "opacity-60",
        )}
      >
        {seen ? "Visto!" : "Visto?"}
      </button>
      </div>
    </li>
  );
}
