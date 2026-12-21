import Link from "next/link";
import { requireMaster } from "@/lib/auth";
import { listCreatures } from "@/lib/data";
import { APP_NAME } from "@/lib/config";
import { CATEGORIES, CATEGORY_LABEL, GROUP_LABEL } from "@/lib/game";
import { BackLink, Page, Stars, buttonClass, cx } from "@/components/ui";
import { CreaturePhoto } from "@/components/creature-photo";
import { Plus } from "@/components/icons";
import { createDemo } from "../actions";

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
                    <CreaturePhoto creature={c} label={false} width={240} className="size-14 shrink-0 rounded-xl" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-lg leading-tight">{c.commonName}</span>
                      <span className="truncate text-on-surface-variant">
                        {GROUP_LABEL[c.group]}
                        {c.scientificName && <span className="italic"> · {c.scientificName}</span>}
                      </span>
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

      <section className="mt-10 rounded-3xl bg-surface-container px-5 py-4" aria-labelledby="testes-heading">
        <h2 id="testes-heading" className="text-lg font-medium">
          Testes
        </h2>
        <p className="mt-1 text-sm text-on-surface-variant">
          Cria uma viagem (modo viagem toda) com 9 participantes fictícios, para testar. Depois é só excluir.
        </p>
        <form action={createDemo} className="mt-3">
          <button type="submit" className={buttonClass("outlined", "min-h-11 px-4")}>
            Criar viagem de demonstração
          </button>
        </form>
      </section>
    </Page>
  );
}
