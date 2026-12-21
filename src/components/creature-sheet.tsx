"use client";

import { useRef, useState } from "react";
import type { CreatureGroup } from "@/db/schema";
import { GROUP_LABEL } from "@/lib/game";
import type { CardCreature } from "./dive-card";
import { CreaturePhoto } from "./creature-photo";
import { PhotoViewer } from "./photo-viewer";
import { Sheet } from "./sheet";
import { ChevronLeft, ChevronRight, Close, Expand } from "./icons";
import { CategoryChip, Stars, cx } from "./ui";

export type SheetCreature = CardCreature & { group?: CreatureGroup };

/**
 * Ficha do bicho: foto inteira (toque para tela cheia com zoom), descrição e
 * o botão "Visto?". Com mais de um bicho, arraste para o lado ou use as setas.
 */
export function CreatureSheet({
  items,
  index,
  onIndexChange,
  onClose,
  isSeen,
  onToggle,
  locked,
  error,
}: {
  items: SheetCreature[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  isSeen: (id: number) => boolean;
  onToggle: (id: number, seen: boolean) => void;
  locked: boolean;
  error?: string | null;
}) {
  const c = items[index];
  const [zoom, setZoom] = useState(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  if (!c) return null;
  const seen = isSeen(c.id);
  const many = items.length > 1;
  const go = (d: number) => {
    const i = index + d;
    if (i >= 0 && i < items.length) onIndexChange(i);
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={c.commonName}
      labelledBy="ficha-titulo"
      titleExtra={
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar ficha"
          className="-mr-2 ml-auto flex size-12 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-on-surface/5 focus-visible:outline-3 focus-visible:outline-primary"
        >
          <Close />
        </button>
      }
    >
      <div
        className="-mx-6 -mt-1 min-h-0 flex-1 touch-pan-y overflow-y-auto px-6"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") go(-1);
          if (e.key === "ArrowRight") go(1);
        }}
        onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s || !many) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 60 && Math.abs(e.clientY - s.y) < 50) go(dx < 0 ? 1 : -1);
        }}
      >
        {c.scientificName && <p className="italic text-on-surface-variant">{c.scientificName}</p>}
        {c.hasPhoto ? (
          <button
            type="button"
            onClick={() => setZoom(true)}
            aria-label={`Ampliar foto de ${c.commonName}`}
            className="relative mt-3 block w-full overflow-hidden rounded-2xl bg-brand-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <CreaturePhoto key={c.id} creature={c} width={960} fit="contain" className="h-[36dvh] w-full bg-transparent!" />
            <span
              className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-sm font-medium text-on-surface"
              aria-hidden="true"
            >
              <Expand size={14} />
              Tela cheia
            </span>
          </button>
        ) : (
          <CreaturePhoto creature={c} className="mt-3 h-40 w-full rounded-2xl" />
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <CategoryChip category={c.category} />
          <Stars category={c.category} size={18} />
          {c.group && <span className="text-on-surface-variant">· {GROUP_LABEL[c.group]}</span>}
        </div>
        {c.tip ? (
          <p className="mt-3 text-lg leading-relaxed">{c.tip}</p>
        ) : (
          <p className="mt-3 text-on-surface-variant">Ainda sem descrição.</p>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-error">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={() => onToggle(c.id, !seen)}
        disabled={locked}
        aria-pressed={seen}
        aria-label={`${c.commonName}: ${seen ? "marcado como visto" : "não marcado"}`}
        className={cx(
          "mt-4 min-h-14 w-full rounded-full text-lg font-medium",
          "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary",
          seen ? "bg-primary text-on-primary" : "border border-outline text-primary",
          locked && "opacity-60",
        )}
      >
        {seen ? "Visto!" : "Visto?"}
      </button>

      {many && (
        <div className="mt-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            className="inline-flex min-h-12 items-center gap-1 rounded-full pl-2 pr-4 font-medium text-primary disabled:opacity-40"
          >
            <ChevronLeft size={22} />
            Anterior
          </button>
          <span className="text-sm text-on-surface-variant">
            {index + 1} de {items.length}
          </span>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={index === items.length - 1}
            className="inline-flex min-h-12 items-center gap-1 rounded-full pl-4 pr-2 font-medium text-primary disabled:opacity-40"
          >
            Próximo
            <ChevronRight size={22} />
          </button>
        </div>
      )}

      {zoom && <PhotoViewer creature={c} onClose={() => setZoom(false)} />}
    </Sheet>
  );
}
