"use client";

import { useEffect, useRef, useState } from "react";
import { photoUrl } from "./creature-photo";
import { Close } from "./icons";

type Pt = { x: number; y: number };
const MAX_SCALE = 5;

/**
 * Foto em tela cheia. Pinça para ampliar, arrasta para mover, dois toques
 * alternam entre 1× e 2,5×. Usa a foto original (até 1600 px).
 */
export function PhotoViewer({
  creature,
  onClose,
}: {
  creature: { id: number; commonName: string; photoVersion: number };
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, Pt>());
  const gesture = useRef<{ dist: number; scale: number; mid: Pt; x: number; y: number } | null>(null);
  const lastTap = useRef(0);
  /** Dedo na tela: sem animação, a foto acompanha o gesto. */
  const [touching, setTouching] = useState(false);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (s: number) => Math.min(MAX_SCALE, Math.max(1, s));

  function onDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setTouching(true);
    const ps = [...pointers.current.values()];
    if (ps.length === 2) {
      gesture.current = {
        dist: dist(ps[0], ps[1]),
        scale: view.scale,
        mid: { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 },
        x: view.x,
        y: view.y,
      };
    } else if (ps.length === 1) {
      gesture.current = { dist: 0, scale: view.scale, mid: ps[0], x: view.x, y: view.y };
    }
  }

  function onMove(e: React.PointerEvent) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    const ps = [...pointers.current.values()];
    if (ps.length >= 2 && g.dist > 0) {
      const mid = { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 };
      setView({ scale: clamp((g.scale * dist(ps[0], ps[1])) / g.dist), x: g.x + mid.x - g.mid.x, y: g.y + mid.y - g.mid.y });
    } else if (ps.length === 1 && view.scale > 1) {
      setView((v) => ({ ...v, x: g.x + ps[0].x - g.mid.x, y: g.y + ps[0].y - g.mid.y }));
    }
  }

  function onUp(e: React.PointerEvent) {
    const wasSingle = pointers.current.size === 1;
    const start = gesture.current?.mid;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) {
      gesture.current = null;
      setTouching(false);
      if (view.scale <= 1.02) setView({ scale: 1, x: 0, y: 0 });
      // Dois toques rápidos no mesmo lugar: alterna o zoom.
      const moved = start ? Math.hypot(e.clientX - start.x, e.clientY - start.y) : 0;
      if (wasSingle && moved < 10) {
        const now = Date.now();
        if (now - lastTap.current < 300) {
          setView((v) => (v.scale > 1 ? { scale: 1, x: 0, y: 0 } : { scale: 2.5, x: 0, y: 0 }));
          lastTap.current = 0;
        } else lastTap.current = now;
      }
    } else {
      // Sobrou um dedo: continua arrastando a partir dele.
      const [p] = [...pointers.current.values()];
      gesture.current = { dist: 0, scale: view.scale, mid: p, x: view.x, y: view.y };
    }
  }

  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-label={`Foto ampliada: ${creature.commonName}`}
      onClose={onClose}
    >
      <div
        className="flex h-full w-full touch-none select-none items-center justify-center overflow-hidden"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={(e) => setView((v) => ({ ...v, scale: clamp(v.scale * (e.deltaY < 0 ? 1.15 : 0.87)) }))}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoUrl(creature)}
          alt={`Foto: ${creature.commonName}`}
          draggable={false}
          className="max-h-full max-w-full object-contain"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            transition: touching ? "none" : "transform 150ms ease-out",
          }}
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent px-4 pb-8 pt-[max(1rem,env(safe-area-inset-top))]">
        <p className="text-lg font-medium">{creature.commonName}</p>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Fechar foto"
          className="pointer-events-auto flex size-12 items-center justify-center rounded-full bg-white/15 focus-visible:outline-3 focus-visible:outline-white"
        >
          <Close size={26} />
        </button>
      </div>
      <p className="pointer-events-none absolute inset-x-0 bottom-0 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-sm text-white/70">
        {view.scale > 1 ? "Arraste para mover · dois toques para voltar" : "Pinça ou dois toques para ampliar"}
      </p>
    </dialog>
  );
}
