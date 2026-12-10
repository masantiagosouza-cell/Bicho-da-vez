import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MASTER_COOKIE, isValidMasterToken } from "./master-token";

/** Garante que quem chama é o master. Use no início de toda ação e página do painel. */
export async function requireMaster(): Promise<void> {
  const store = await cookies();
  if (!(await isValidMasterToken(store.get(MASTER_COOKIE)?.value))) {
    redirect("/master/login");
  }
}
