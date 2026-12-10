import { requireMaster } from "@/lib/auth";
import { listCreatures } from "@/lib/data";
import { buildCardsPdf, pdfFileName } from "@/lib/cards-pdf";
import { CATEGORIES } from "@/lib/game";
import type { Category } from "@/db/schema";

/** PDF com as cartas do catálogo (criaturas ativas). ?categoria=comum|possivel|rara filtra. */
export async function GET(req: Request) {
  await requireMaster();
  const cat = new URL(req.url).searchParams.get("categoria") as Category | null;
  const all = (await listCreatures()).filter((c) => c.active && (!cat || c.category === cat));
  // Ordem: comuns, possíveis, raras; dentro de cada uma, por nome.
  all.sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.commonName.localeCompare(b.commonName, "pt-BR"));
  if (!all.length) return new Response("Nenhuma criatura ativa.", { status: 404 });
  const pdf = await buildCardsPdf(all, "Cartas do catálogo");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${pdfFileName(cat ? `catalogo-${cat}` : "catalogo")}"`,
      "Cache-Control": "no-store",
    },
  });
}
