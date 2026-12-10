"use client";

import { usePathname } from "next/navigation";
import { TopBar } from "@/components/brand/logo";

export function MasterTopBar() {
  const path = usePathname();
  if (path.startsWith("/master/login") || path.endsWith("/qr")) return null;
  return (
    <TopBar href="/master">
      <span className="rounded-lg bg-surface-container px-2.5 py-1 text-sm font-medium text-on-surface-variant">Divemaster</span>
    </TopBar>
  );
}
