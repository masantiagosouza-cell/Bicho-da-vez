import Link from "next/link";
import { requireMaster } from "@/lib/auth";
import { listCreatures } from "@/lib/data";
import { APP_NAME } from "@/lib/config";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/game";
import { BackLink, Page, Stars, buttonClass, cx } from "@/components/ui";
import { CreaturePhoto } from "@/components/creature-photo";
import { Plus } from "@/components/icons";

export const metadata = { title: `Catálogo · ${APP_NAME}` };

const PLURAL = { comum: "Comuns", possivel: "Possíveis", rara: "Raras" } as const;

export default async function CatalogPage() {
  await requireMaster();
  const all = await listCreatures();

  return (
    <Page>
      <BackLink href="/master" label="Viagens" />
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-3xl">Catálogo</h1>
        <Link href="/master/catalogo/nova" className={buttonClass("filled", "pl-4")}>
          <Plus size={20} />
          Nova criatura
        </Link>
      </div>
      <p className="mt-1 text-on-surface-variant">{all.length} criaturas. Toque em uma para editar ou trocar a foto.</p>

      <section className="mt-5 rounded-3xl bg-surface-container px-5 py-4" aria-labelledby="print-heading">
        <h2 id="print-heading" className="text-lg font-medium">
          Imprimir cartas
        </h2>
        <p className="text-sm text-on-surface-variant">
          PDF em A4, 4 cartas de 92 × 128 mm por folha, com marcas de corte. Imprima em tamanho real (100%), sem
          “ajustar à página”. Só entram as criaturas ativas.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href="/master/catalogo/cartas" target="_blank" rel="noopener" className={buttonClass("filled", "min-h-11 px-4")}>
            Todas
          </a>
          {CATEGORIES.map((cat) => (
            <a
              key={cat}
              href={`/master/catalogo/cartas?categoria=${cat}`}
              target="_blank"
              rel="noopener"
              className={buttonClass("outlined", "min-h-11 px-4")}
            >
              {PLURAL[cat]}
            </a>
          ))}
        </div>
      </section>

      {CATEGORIES.map((cat) => {
        const list = all.filter((c) => c.category === cat);
        return (
          <section key={cat} className="mt-8" aria-label={CATEGORY_LABEL[cat]}>
            <div className="mb-3 flex items-center gap-3">
              <h2 className="text-xl">{PLURAL[cat]}</h2>
              <Stars category={cat} size={18} />
            </div>
            <ul className="divide-y divide-outline-variant/60 overflow-hidden rounded-3xl border border-outline-variant/70 bg-surface-card">
              {list.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/master/catalogo/${c.id}`}
                    className={cx("flex items-center gap-4 px-4 py-3 hover:bg-on-surface/[0.03]", !c.active && "opacity-60")}
                  >
                    <CreaturePhoto creature={c} label={false} className="size-14 shrink-0 rounded-xl" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-lg leading-tight">{c.commonName}</span>
                      {c.scientificName && (
                        <span className="truncate italic text-on-surface-variant">{c.scientificName}</span>
                      )}
                    </span>
                    {!c.active && (
                      <span className="rounded-lg bg-surface-container-high px-2 py-0.5 text-sm text-on-surface-variant">
                        Desativada
                      </span>
                    )}
                    {!c.hasPhoto && c.active && (
                      <span className="text-sm text-on-surface-variant">sem foto</span>
                    )}
                  </Link>
                </li>
              ))}
              {list.length === 0 && <li className="px-4 py-4 text-on-surface-variant">Nenhuma criatura.</li>}
            </ul>
          </section>
        );
      })}
    </Page>
  );
}
