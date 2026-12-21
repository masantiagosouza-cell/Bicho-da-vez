import { eq } from "drizzle-orm";
import sharp from "sharp";
import { db } from "@/db";
import { creaturePhotos } from "@/db/schema";

/** Larguras de miniatura aceitas em ?w= (o resto recebe a foto original, até 1600 px). */
const WIDTHS = new Set([240, 480, 960]);

export async function GET(req: Request, ctx: RouteContext<"/foto/[id]">) {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const [photo] = await db.select().from(creaturePhotos).where(eq(creaturePhotos.creatureId, id));
  if (!photo) return new Response("Not found", { status: 404 });

  // A URL leva ?v=<versão>: uma foto nova gera uma URL nova, então o cache pode ser eterno.
  const cache = {
    "Cache-Control": "public, max-age=31536000, immutable",
    "CDN-Cache-Control": "public, max-age=31536000, immutable",
  };
  const w = Number(new URL(req.url).searchParams.get("w"));
  if (WIDTHS.has(w) && (!photo.width || photo.width > w)) {
    // Miniatura para a grade de bichos: ~30 KB em vez de ~300 KB, importante no 4G do barco.
    const small = await sharp(photo.data).resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    return new Response(new Uint8Array(small), { headers: { "Content-Type": "image/webp", ...cache } });
  }
  return new Response(new Uint8Array(photo.data), { headers: { "Content-Type": photo.mime, ...cache } });
}
