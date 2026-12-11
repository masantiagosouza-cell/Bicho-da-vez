"use client";

import { useRef } from "react";
import type { Category } from "@/db/schema";
import { CARD_PHOTO_ASPECT, MAX_ZOOM, cropWindow, type Crop } from "@/lib/crop";
import { CategoryChip, Stars } from "@/components/ui";

/** Moldura no formato da foto da carta impressa: arrastar move, zoom aproxima. */
export function PhotoFramer({
  src,
  dims,
  onDims,
  crop,
  onChange,
  category,
}: {
  src: string;
  dims: { w: number; h: number } | null;
  onDims: (d: { w: number; h: number }) => void;
  crop: Crop;
  onChange: (c: Crop) => void;
  category: Category;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  const win = dims ? cropWindow(dims.w, dims.h, crop) : null;

  function settle(next: Crop) {
    if (!dims) return onChange(next);
    const c = cropWindow(dims.w, dims.h, next);
    onChange({ x: c.x, y: c.y, zoom: c.zoom });
  }

  function distance() {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function onPointerDown(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) pinch.current = { dist: distance(), zoom: crop.zoom };
  }

  function onPointerMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !win || !frame.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      settle({ ...crop, zoom: Math.min(MAX_ZOOM, Math.max(1, (pinch.current.zoom * distance()) / pinch.current.dist)) });
      return;
    }
    const r = frame.current.getBoundingClientRect();
    settle({
      x: crop.x - ((e.clientX - prev.x) / r.width) * win.w,
      y: crop.y - ((e.clientY - prev.y) / r.height) * win.h,
      zoom: crop.zoom,
    });
  }

  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }

  // Sangria: 3 mm de cada lado e no topo, cortados na impressão
  const bleedX = (3 / 98) * 100;
  const bleedY = (3 / 77) * 100;

  return (
    <div>
      <div
        ref={frame}
        className="relative w-full cursor-grab touch-none select-none overflow-hidden rounded-2xl bg-surface-container active:cursor-grabbing"
        style={{ aspectRatio: CARD_PHOTO_ASPECT }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        aria-label="Enquadramento da foto: arraste para mover"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Prévia da foto na carta"
          draggable={false}
          // A foto pode já estar no cache e carregar antes do React: aí o onLoad não dispara.
          ref={(el) => {
            if (el?.complete && el.naturalWidth && !dims) onDims({ w: el.naturalWidth, h: el.naturalHeight });
          }}
          onLoad={(e) => onDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          className="pointer-events-none absolute max-w-none"
          style={
            win
              ? {
                  width: `${100 / win.w}%`,
                  height: `${100 / win.h}%`,
                  left: `${(-(win.x - win.w / 2) / win.w) * 100}%`,
                  top: `${(-(win.y - win.h / 2) / win.h) * 100}%`,
                }
              : { width: "100%", height: "100%", objectFit: "cover", opacity: 0 }
          }
        />
        {/* Linha de corte e os selos que vão por cima da foto na carta */}
        <div
          className="pointer-events-none absolute border border-dashed border-white/80 shadow-[0_0_0_999px_rgb(0_0_0/0.28)]"
          style={{ left: `${bleedX}%`, right: `${bleedX}%`, top: `${bleedY}%`, bottom: 0 }}
        >
          <span className="absolute left-2 top-2 scale-90 origin-top-left">
            <CategoryChip category={category} />
          </span>
          <span className="absolute right-2 top-2 rounded-full bg-white px-2 py-1">
            <Stars category={category} size={14} />
          </span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="text-sm font-medium text-on-surface-variant">Zoom</span>
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={crop.zoom}
          onChange={(e) => settle({ ...crop, zoom: Number(e.target.value) })}
          className="h-11 flex-1 accent-primary"
          aria-label="Zoom da foto na carta"
        />
        <button
          type="button"
          onClick={() => onChange({ x: 0.5, y: 0.5, zoom: 1 })}
          className="min-h-11 rounded-full px-3 text-sm font-medium text-primary hover:bg-primary/5"
        >
          Centralizar
        </button>
      </div>
      <p className="text-sm text-on-surface-variant">
        Arraste a foto (ou use dois dedos) para enquadrar o bicho. A área clara é a que sai na carta impressa.
      </p>
    </div>
  );
}
