import { requireMaster } from "@/lib/auth";
import { getTrip, listDives } from "@/lib/data";
import { buildCardsPdf, pdfFileName } from "@/lib/cards-pdf";
import { CATEGORIES } from "@/lib/game";
import type { Creature } from "@/db/schema";

/** PDF com as cartas dos mergulhos da viagem (cada criatura uma vez). */
export async function GET(_req: Request, ctx: RouteContext<"/master/viagens/[id]/cartas">) {
  await requireMaster();
  const trip = await getTrip(Number((await ctx.params).id));
  if (!trip) return new Response("Viagem não encontrada", { status: 404 });
  const dives = await listDives(trip.id);
  const seen = new Set<number>();
  const list: Creature[] = [];
  for (const d of dives) {
    for (const cat of CATEGORIES) {
      const c = d.cards[cat];
      if (!seen.has(c.id)) {
        seen.add(c.id);
        list.push(c);
      }
    }
  }
  if (!list.length) return new Response("Esta viagem ainda não tem mergulhos.", { status: 404 });
  const pdf = await buildCardsPdf(list, `Cartas · ${trip.name}`);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${pdfFileName(trip.name)}"`,
      "Cache-Control": "no-store",
    },
  });
}
