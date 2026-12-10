import { eq } from "drizzle-orm";
import { db } from "@/db";
import { creaturePhotos } from "@/db/schema";

export async function GET(_req: Request, ctx: RouteContext<"/foto/[id]">) {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const [photo] = await db.select().from(creaturePhotos).where(eq(creaturePhotos.creatureId, id));
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(photo.data), {
    headers: {
      "Content-Type": photo.mime,
      // A URL leva ?v=<versão>: uma foto nova gera uma URL nova.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
