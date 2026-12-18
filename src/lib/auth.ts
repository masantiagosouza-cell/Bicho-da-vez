import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, isNull, lt } from "drizzle-orm";
import { db } from "@/db";
import { staffSessions } from "@/db/schema";
import { MASTER_COOKIE, isValidMasterToken } from "./master-token";

/** Cookie com o id da sessão de quem entrou (nome do staff). */
export const STAFF_COOKIE = "bicho_staff";
/** Último nome usado neste aparelho: preenche a tela de entrada. */
export const STAFF_NAME_COOKIE = "bicho_staff_nome";

export type Staff = { sessionId: string; name: string };

/**
 * Garante que quem chama é do staff e devolve quem é. Use no início de toda ação e
 * página do painel. Sem senha válida ou sem nome registrado, volta para a entrada.
 */
export const requireMaster = cache(async (): Promise<Staff> => {
  const store = await cookies();
  if (!(await isValidMasterToken(store.get(MASTER_COOKIE)?.value))) redirect("/master/login");
  const sessionId = store.get(STAFF_COOKIE)?.value;
  const [session] = sessionId
    ? await db
        .select({ id: staffSessions.id, name: staffSessions.name })
        .from(staffSessions)
        .where(and(eq(staffSessions.id, sessionId), isNull(staffSessions.endedAt)))
    : [];
  if (!session) redirect("/master/login");
  // "Visto por último": no máximo uma gravação a cada 5 minutos por aparelho.
  await db
    .update(staffSessions)
    .set({ lastSeenAt: new Date() })
    .where(and(eq(staffSessions.id, session.id), lt(staffSessions.lastSeenAt, new Date(Date.now() - 5 * 60_000))));
  return { sessionId: session.id, name: session.name };
});

/** Tipo de aparelho a partir do navegador, só para reconhecer quem é quem. */
export function deviceLabel(userAgent: string | null): string {
  const ua = userAgent ?? "";
  if (/iPad/i.test(ua)) return "iPad";
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? "Android" : "Tablet Android";
  if (/Macintosh|Mac OS X/i.test(ua)) return "Mac";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Linux|CrOS/i.test(ua)) return "Computador";
  return "Aparelho desconhecido";
}
