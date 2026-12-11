/**
 * Enquadramento da foto na carta impressa.
 * A moldura tem a proporção da área da foto na carta (com sangria). Com zoom 1 a foto
 * cobre a moldura inteira; zoom 2 mostra metade da largura, e assim por diante.
 * cropX/cropY: centro da janela visível, em frações da foto (0–1).
 */
export const CARD_PHOTO_ASPECT = 98 / 77; // (92 + 2×3) × (74 + 3) mm
export const MAX_ZOOM = 3;

export type Crop = { x: number; y: number; zoom: number };
export const DEFAULT_CROP: Crop = { x: 0.5, y: 0.5, zoom: 1 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Janela visível em frações da foto (w, h) e o centro já limitado para não sair dela. */
export function cropWindow(imgW: number, imgH: number, crop: Crop, aspect = CARD_PHOTO_ASPECT) {
  const zoom = clamp(crop.zoom || 1, 1, MAX_ZOOM);
  const r = imgW / imgH;
  // Fração da foto visível com zoom 1 (cover)
  let w = r > aspect ? aspect / r : 1;
  let h = r > aspect ? 1 : r / aspect;
  w /= zoom;
  h /= zoom;
  const x = clamp(crop.x, w / 2, 1 - w / 2);
  const y = clamp(crop.y, h / 2, 1 - h / 2);
  return { x, y, w, h, zoom };
}

/** Recorte em pixels (para o sharp). */
export function cropRect(imgW: number, imgH: number, crop: Crop, aspect = CARD_PHOTO_ASPECT) {
  const c = cropWindow(imgW, imgH, crop, aspect);
  const width = Math.max(1, Math.round(c.w * imgW));
  const height = Math.max(1, Math.round(c.h * imgH));
  const left = clamp(Math.round((c.x - c.w / 2) * imgW), 0, imgW - width);
  const top = clamp(Math.round((c.y - c.h / 2) * imgH), 0, imgH - height);
  return { left, top, width, height };
}

/** Valida o que veio do formulário. */
export function parseCrop(x: unknown, y: unknown, zoom: unknown): Crop {
  const n = (v: unknown, d: number) => (Number.isFinite(Number(v)) && v !== "" && v != null ? Number(v) : d);
  return {
    x: clamp(n(x, 0.5), 0, 1),
    y: clamp(n(y, 0.5), 0, 1),
    zoom: clamp(n(zoom, 1), 1, MAX_ZOOM),
  };
}
