import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  PDFDocument,
  PDFFont,
  PDFPage,
  rgb,
  pushGraphicsState,
  popGraphicsState,
  moveTo,
  lineTo,
  appendBezierCurve,
  closePath,
  clip,
  endPath,
} from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import sharp from "sharp";
import { cropRect, DEFAULT_CROP, type Crop } from "./crop";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { creaturePhotos, type Category, type Creature } from "@/db/schema";
import { APP_NAME } from "./config";
import { CATEGORY_LABEL, SLOT_POINTS } from "./game";

/*
 * Cartas para impressão: A4 com 4 cartas de 92 × 128 mm (2 × 2), foto de
 * ponta a ponta no topo e marcas de corte nas margens. A foto e a faixa de
 * baixo passam 3 mm da linha de corte ("sangria"): o corte nunca deixa
 * filete branco.
 */

const MM = 72 / 25.4;
const A4 = { w: 210, h: 297 };
const CARD = { w: 92, h: 128 };
const BLEED = 3;
const GAP = 2 * BLEED;
const COLS = 2;
const ROWS = 2;
const GRID = { w: COLS * CARD.w + (COLS - 1) * GAP, h: ROWS * CARD.h + (ROWS - 1) * GAP };
const MARGIN = { x: (A4.w - GRID.w) / 2, y: (A4.h - GRID.h) / 2 };

const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

const C = {
  text: hex("#181C20"),
  textVariant: hex("#41484D"),
  primary: hex("#00658F"),
  outline: hex("#C1C7CE"),
  star: hex("#B58100"),
  chipBg: { comum: hex("#D3E5F0"), possivel: hex("#FFE7B0"), rara: hex("#FFDAD3") } as Record<Category, ReturnType<typeof rgb>>,
  chipFg: { comum: hex("#0B4A63"), possivel: hex("#5C4300"), rara: hex("#8A2A14") } as Record<Category, ReturnType<typeof rgb>>,
  photoBg: { comum: hex("#DDE8EF"), possivel: hex("#F1E6D1"), rara: hex("#F5DBD6") } as Record<Category, ReturnType<typeof rgb>>,
  strip: { comum: hex("#9CC3D9"), possivel: hex("#F2C75C"), rara: hex("#E8A396") } as Record<Category, ReturnType<typeof rgb>>,
};

/** Altura visível da foto e da faixa de baixo, em mm. */
const PHOTO_H = 74;
const STRIP_H = 3;

const STAR_PATH =
  "M12 2.8l2.75 5.9 6.45.75-4.78 4.4 1.3 6.37L12 16.98 6.28 20.22l1.3-6.37L2.8 9.45l6.45-.75z";

type Fonts = { regular: PDFFont; italic: PDFFont; medium: PDFFont; bold: PDFFont };

async function loadFonts(doc: PDFDocument): Promise<Fonts> {
  doc.registerFontkit(fontkit);
  const dir = path.join(process.cwd(), "assets", "fonts");
  const load = async (f: string) => doc.embedFont(await readFile(path.join(dir, f)), { subset: true });
  const [regular, italic, medium, bold] = await Promise.all([
    load("Roboto_400Regular.ttf"),
    load("Roboto_400Regular_Italic.ttf"),
    load("Roboto_500Medium.ttf"),
    load("Roboto_700Bold.ttf"),
  ]);
  return { regular, italic, medium, bold };
}

/** Caneta em mm, com origem no canto superior esquerdo de cada carta. */
class Pen {
  constructor(
    readonly page: PDFPage,
    private ox: number,
    private oy: number,
  ) {}
  X = (mm: number) => (this.ox + mm) * MM;
  Y = (mm: number) => (A4.h - (this.oy + mm)) * MM;

  roundRect(x: number, y: number, w: number, h: number, r: number, fill?: ReturnType<typeof rgb>, stroke?: ReturnType<typeof rgb>, strokeMm = 0.3) {
    const R = r * MM, W = w * MM, H = h * MM;
    const p = `M ${R} 0 H ${W - R} Q ${W} 0 ${W} ${R} V ${H - R} Q ${W} ${H} ${W - R} ${H} H ${R} Q 0 ${H} 0 ${H - R} V ${R} Q 0 0 ${R} 0 Z`;
    this.page.drawSvgPath(p, {
      x: this.X(x),
      y: this.Y(y),
      color: fill,
      borderColor: stroke,
      borderWidth: stroke ? strokeMm * MM : 0,
    });
  }

  /** Recorta (clip) um retângulo arredondado; use dentro de save()/restore(). */
  clipRoundRect(x: number, y: number, w: number, h: number, r: number) {
    const x0 = this.X(x), y1 = this.Y(y), x1 = this.X(x + w), y0 = this.Y(y + h), R = r * MM, k = 0.5523 * R;
    this.page.pushOperators(
      pushGraphicsState(),
      moveTo(x0 + R, y0),
      lineTo(x1 - R, y0),
      appendBezierCurve(x1 - R + k, y0, x1, y0 + R - k, x1, y0 + R),
      lineTo(x1, y1 - R),
      appendBezierCurve(x1, y1 - R + k, x1 - R + k, y1, x1 - R, y1),
      lineTo(x0 + R, y1),
      appendBezierCurve(x0 + R - k, y1, x0, y1 - R + k, x0, y1 - R),
      lineTo(x0, y0 + R),
      appendBezierCurve(x0, y0 + R - k, x0 + R - k, y0, x0 + R, y0),
      closePath(),
      clip(),
      endPath(),
    );
  }
  restore() {
    this.page.pushOperators(popGraphicsState());
  }

  /** Texto com a linha de base em y (mm). */
  text(s: string, x: number, y: number, font: PDFFont, pt: number, color: ReturnType<typeof rgb>) {
    this.page.drawText(s, { x: this.X(x), y: this.Y(y), font, size: pt, color });
  }

  star(x: number, y: number, size: number) {
    this.page.drawSvgPath(STAR_PATH, { x: this.X(x), y: this.Y(y), scale: (size * MM) / 24, color: C.star });
  }
}

const widthMm = (s: string, font: PDFFont, pt: number) => font.widthOfTextAtSize(s, pt) / MM;

function wrap(s: string, font: PDFFont, pt: number, maxMm: number): string[] {
  const words = s.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (widthMm(test, font, pt) <= maxMm || !line) line = test;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Quebra em até `maxLines`, diminuindo a fonte se precisar; corta com "…" no fim. */
function fit(s: string, font: PDFFont, pt: number, minPt: number, maxMm: number, maxLines: number) {
  let size = pt;
  let lines = wrap(s, font, size, maxMm);
  while ((lines.length > maxLines || lines.some((l) => widthMm(l, font, size) > maxMm)) && size > minPt) {
    size -= 0.5;
    lines = wrap(s, font, size, maxMm);
  }
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    let last = lines[maxLines - 1];
    while (last.length > 1 && widthMm(`${last}…`, font, size) > maxMm) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.trimEnd()}…`;
  }
  return { lines, size };
}

type PhotoImg = Awaited<ReturnType<PDFDocument["embedJpg"]>>;

function drawCard(pen: Pen, c: Creature, f: Fonts, photo: PhotoImg | null) {
  const cat = c.category;
  const P = 5; // margem do texto
  const inner = CARD.w - 2 * P;

  // Foto de ponta a ponta, com sangria no topo e nas laterais
  const ph = { x: -BLEED, y: -BLEED, w: CARD.w + 2 * BLEED, h: PHOTO_H + BLEED };
  pen.roundRect(ph.x, ph.y, ph.w, ph.h, 0, C.photoBg[cat]);
  if (photo) {
    const scale = Math.max(ph.w / photo.width, ph.h / photo.height);
    const w = photo.width * scale, h = photo.height * scale;
    pen.clipRoundRect(ph.x, ph.y, ph.w, ph.h, 0);
    pen.page.drawImage(photo, {
      x: pen.X(ph.x + (ph.w - w) / 2),
      y: pen.Y(ph.y + (ph.h + h) / 2),
      width: w * MM,
      height: h * MM,
    });
    pen.restore();
  } else {
    const t = "Foto da criatura";
    pen.text(t, (CARD.w - widthMm(t, f.regular, 11)) / 2, PHOTO_H / 2 + 1.5, f.regular, 11, C.textVariant);
  }

  // Categoria (canto esquerdo) e estrelas (canto direito) sobre a foto
  const label = CATEGORY_LABEL[cat];
  const chipPt = 11;
  const chipW = widthMm(label, f.medium, chipPt) + 6;
  pen.roundRect(4, 4, chipW, 7.4, 2.2, C.chipBg[cat]);
  pen.text(label, 7, 9.15, f.medium, chipPt, C.chipFg[cat]);
  const n = SLOT_POINTS[cat];
  const s = 6;
  const pillW = n * s + (n - 1) * 0.6 + 4;
  pen.roundRect(CARD.w - 4 - pillW, 4, pillW, 7.4, 3.7, hex("#FFFFFF"));
  for (let i = 0; i < n; i++) pen.star(CARD.w - 4 - pillW + 2 + i * (s + 0.6), 4.7, s);

  // Nome comum e científico
  let y = PHOTO_H + 4;
  const name = fit(c.commonName, f.bold, 22, 15, inner, 2);
  for (const line of name.lines) {
    y += name.size * 0.36;
    pen.text(line, P, y, f.bold, name.size, C.text);
    y += 1.4;
  }
  if (c.scientificName) {
    const sci = fit(c.scientificName, f.italic, 12, 9, inner, 2);
    y += 0.6;
    for (const line of sci.lines) {
      y += sci.size * 0.4;
      pen.text(line, P, y, f.italic, sci.size, C.textVariant);
    }
  }

  // Sobre o bicho
  if (c.tip) {
    const bottom = CARD.h - STRIP_H - 3;
    const pt = 11;
    const lineH = pt * 0.46;
    const top = y + 4;
    const maxLines = Math.max(1, Math.floor((bottom - top) / lineH));
    const about = fit(c.tip, f.regular, pt, 8.5, inner, maxLines);
    let ty = top;
    for (const line of about.lines) {
      ty += about.size * 0.46;
      pen.text(line, P, ty - 1, f.regular, about.size, C.text);
    }
  }

  // Faixa da cor da categoria no pé da carta (com sangria)
  pen.roundRect(-BLEED, CARD.h - STRIP_H, CARD.w + 2 * BLEED, STRIP_H + BLEED, 0, C.strip[cat]);
}

function drawCropMarks(page: PDFPage, rows: number) {
  const color = hex("#41484D");
  const th = 0.25;
  const line = (x1: number, y1: number, x2: number, y2: number) =>
    page.drawLine({ start: { x: x1 * MM, y: (A4.h - y1) * MM }, end: { x: x2 * MM, y: (A4.h - y2) * MM }, thickness: th, color });
  const len = Math.min(5, MARGIN.x - BLEED - 2);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < COLS; i++) xs.push(MARGIN.x + i * (CARD.w + GAP), MARGIN.x + i * (CARD.w + GAP) + CARD.w);
  for (let j = 0; j < rows; j++) ys.push(MARGIN.y + j * (CARD.h + GAP), MARGIN.y + j * (CARD.h + GAP) + CARD.h);
  const bottom = MARGIN.y + rows * CARD.h + (rows - 1) * GAP;
  const vLen = Math.min(6, MARGIN.y - BLEED - 3);
  for (const x of xs) {
    line(x, MARGIN.y - BLEED - 1, x, MARGIN.y - BLEED - 1 - vLen);
    line(x, bottom + BLEED + 1, x, bottom + BLEED + 1 + vLen);
  }
  for (const y of ys) {
    line(MARGIN.x - BLEED - 1, y, MARGIN.x - BLEED - 1 - len, y);
    line(MARGIN.x + GRID.w + BLEED + 1, y, MARGIN.x + GRID.w + BLEED + 1 + len, y);
  }
}

/** Tamanho em pixels da foto na carta (largura + sangria × altura + sangria, ~270 dpi). */
const PHOTO_PX = {
  w: Math.round(((CARD.w + 2 * BLEED) / 25.4) * 270),
  h: Math.round(((PHOTO_H + BLEED) / 25.4) * 270),
};

/** Foto reduzida para impressão (~300 dpi na carta): mantém o PDF leve. */
async function loadPhotos(doc: PDFDocument, ids: number[], crops: Map<number, Crop>) {
  const map = new Map<number, PhotoImg>();
  if (!ids.length) return map;
  const rows = await db.select().from(creaturePhotos).where(inArray(creaturePhotos.creatureId, ids));
  for (const r of rows) {
    try {
      // Recorta no enquadramento escolhido no catálogo, já no formato da área da foto
      // (com sangria), a ~270 dpi.
      const { data, info } = await sharp(r.data).rotate().toBuffer({ resolveWithObject: true });
      const crop = crops.get(r.creatureId) ?? DEFAULT_CROP;
      const jpg = await sharp(data)
        .extract(cropRect(info.width, info.height, crop))
        .resize({ width: PHOTO_PX.w, height: PHOTO_PX.h, fit: "cover" })
        .jpeg({ quality: 80 })
        .toBuffer();
      map.set(r.creatureId, await doc.embedJpg(jpg));
    } catch {
      // foto ilegível: a carta sai com o placeholder
    }
  }
  return map;
}

export async function buildCardsPdf(creatureList: Creature[], title: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setCreator(APP_NAME);
  doc.setLanguage("pt-BR");
  const fonts = await loadFonts(doc);
  const withPhoto = creatureList.filter((c) => c.hasPhoto);
  const crops = new Map(withPhoto.map((c) => [c.id, { x: c.cropX, y: c.cropY, zoom: c.cropZoom }]));
  const photos = await loadPhotos(doc, withPhoto.map((c) => c.id), crops);

  const perPage = COLS * ROWS;
  const pages = Math.max(1, Math.ceil(creatureList.length / perPage));
  for (let pi = 0; pi < pages; pi++) {
    const page = doc.addPage([A4.w * MM, A4.h * MM]);
    const onPage = creatureList.slice(pi * perPage, (pi + 1) * perPage);
    const note = `${title} · folha ${pi + 1} de ${pages} · imprima em tamanho real (100%) e corte nas marcas`;
    page.drawText(note, {
      x: MARGIN.x * MM,
      y: 4.5 * MM,
      size: 6.5,
      font: fonts.regular,
      color: C.textVariant,
    });
    onPage.forEach((c, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const pen = new Pen(page, MARGIN.x + col * (CARD.w + GAP), MARGIN.y + row * (CARD.h + GAP));
      drawCard(pen, c, fonts, photos.get(c.id) ?? null);
    });
    drawCropMarks(page, Math.ceil(onPage.length / COLS));
  }
  return doc.save();
}

export function pdfFileName(s: string) {
  const slug = s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `cartas-${slug || "bicho-da-vez"}.pdf`;
}
