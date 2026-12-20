"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fish, Person, Podium, Waves } from "@/components/icons";
import type { TripMode } from "@/db/schema";
import { cx } from "@/components/ui";

export function BottomNav({ code, mode }: { code: string; mode: TripMode }) {
  const pathname = usePathname();
  const items = [
    mode === "viagem"
      ? { href: `/v/${code}/bichos`, label: "Bichos", icon: Fish }
      : { href: `/v/${code}/mergulhos`, label: "Mergulhos", icon: Waves },
    { href: `/v/${code}/ranking`, label: "Ranking", icon: Podium },
    { href: `/v/${code}/perfil`, label: "Perfil", icon: Person },
  ];
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 bg-surface-container pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-lg">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="flex min-h-20 flex-col items-center justify-center gap-1 pb-3 pt-3"
              >
                <span
                  className={cx(
                    "flex h-8 w-16 items-center justify-center rounded-full",
                    active ? "bg-primary-container text-on-primary-container" : "text-on-surface-variant",
                  )}
                >
                  <Icon size={24} />
                </span>
                <span className={cx("text-sm", active ? "font-bold text-on-surface" : "font-medium text-on-surface-variant")}>
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
