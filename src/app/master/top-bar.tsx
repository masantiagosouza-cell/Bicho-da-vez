"use client";

import { usePathname } from "next/navigation";
import { TopBar } from "@/components/brand/logo";
import { Logout } from "@/components/icons";
import { logout } from "./actions";

export function MasterTopBar() {
  const path = usePathname();
  if (path.startsWith("/master/login") || path.endsWith("/qr")) return null;
  return (
    <TopBar href="/master">
      {path === "/master" ? (
        <form action={logout}>
          <button
            type="submit"
            className="-mr-2 inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-full px-3 font-medium text-primary hover:bg-primary/5 focus-visible:outline-3 focus-visible:outline-primary"
          >
            <Logout size={20} />
            Sair
          </button>
        </form>
      ) : (
        <span className="rounded-lg bg-surface-container px-2.5 py-1 text-sm font-medium text-on-surface-variant">Divemaster/instrutor</span>
      )}
    </TopBar>
  );
}
