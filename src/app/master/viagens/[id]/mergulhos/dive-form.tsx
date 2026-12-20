"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Category, Slot } from "@/db/schema";
import { CARDS_PER_CATEGORY, CATEGORIES, CATEGORY_LABEL, SLOTS, SLOT_CATEGORY } from "@/lib/game";
import { deleteDive, saveDive } from "@/app/master/actions";
import { BackLink, Button, CategoryChip, Stars, cx } from "@/components/ui";
import { CreaturePhoto } from "@/components/creature-photo";
import { Sheet } from "@/components/sheet";
import { Check, Plus } from "@/components/icons";
import type { DiveEditorData } from "./load";

type Creature = DiveEditorData["creatures"][number];

const PLURAL: Record<Category, string> = { comum: "comuns", possivel: "possíveis", rara: "raros" };

const DASHED_THUMB: Record<Category, string> = {
  comum: "border-comum-fg/40 text-comum-fg",
  possivel: "border-possivel-fg/40 text-possivel-fg",
  rara: "border-rara-border text-rara-fg",
};

export function DiveForm({ data }: { data: DiveEditorData }) {
  const router = useRouter();
  const editing = !!data.dive;
  const number = data.dive?.number ?? data.nextNumber;
  const backHref = `/master/viagens/${data.trip.id}`;

  const [siteId, setSiteId] = useState<number | null>(data.dive?.siteId ?? null);
  const [newSite, setNewSite] = useState<string | null>(null); // null = campo fechado
  const [cards, setCards] = useState(data.selected);
  const [picking, setPicking] = useState<Slot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const byId = new Map(data.creatures.map((c) => [c.id, c]));

  function submit() {
    setError(null);
    start(async () => {
      const res = await saveDive({
        tripId: data.trip.id,
        diveId: data.dive?.id,
        siteId: newSite ? undefined : (siteId ?? undefined),
        newSiteName: newSite ?? undefined,
        cards,
      });
      if ("error" in res) setError(res.error);
      else {
        router.push(backHref);
        router.refresh();
      }
    });
  }

  return (
    <main className="mx-auto w-full max-w-lg px-5 pb-40 pt-6">
      <BackLink href={backHref} label={data.trip.name} />
      <h1 className="mt-2 text-3xl">
        {editing ? "Editar mergulho" : "Novo mergulho"} · nº {number}
      </h1>

      <section className="mt-7" aria-labelledby="site-heading">
        <h2 id="site-heading" className="text-xl">
          Ponto de mergulho
        </h2>
        <p className="text-on-surface-variant">Pontos que você já usou ficam salvos aqui.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          {data.sites.map((s) => {
            const on = newSite === null && siteId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setSiteId(s.id);
                  setNewSite(null);
                }}
                className={cx(
                  "inline-flex min-h-12 items-center gap-2 rounded-xl px-5 text-lg",
                  on
                    ? "bg-primary-container text-on-primary-container"
                    : "border border-outline-variant text-on-surface-variant hover:bg-on-surface/5",
                )}
              >
                {on && <Check size={20} />}
                {s.name}
              </button>
            );
          })}
          {newSite === null && (
            <button
              type="button"
              onClick={() => setNewSite("")}
              className="inline-flex min-h-12 items-center gap-1 rounded-xl border border-dashed border-outline px-5 text-lg font-medium text-primary hover:bg-primary/5"
            >
              + Novo ponto
            </button>
          )}
        </div>
        {newSite !== null && (
          <div className="mt-3 flex items-end gap-2">
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="new-site" className="px-1 text-sm font-medium text-primary">
                Nome do novo ponto
              </label>
              <input
                id="new-site"
                autoFocus
                value={newSite}
                maxLength={40}
                onChange={(e) => setNewSite(e.target.value)}
                placeholder="Ex.: Ilha da Josefa"
                className="w-full rounded-xl border-2 border-primary bg-surface-card px-4 py-3 text-lg outline-none"
              />
            </div>
            <Button type="button" variant="text" onClick={() => setNewSite(null)}>
              Cancelar
            </Button>
          </div>
        )}
      </section>

      <section className="mt-8" aria-labelledby="cards-heading">
        <h2 id="cards-heading" className="text-xl">
          Cartas do mergulho
        </h2>
        <p className="text-on-surface-variant">3 comuns, 2 possíveis e 1 raro, todos diferentes.</p>
        {CATEGORIES.map((cat) => (
        <div key={cat} className="mt-4">
        <h3 className="mb-2 flex items-center gap-2 px-1 font-medium">
          {CARDS_PER_CATEGORY[cat]} {CARDS_PER_CATEGORY[cat] === 1 ? CATEGORY_LABEL[cat].toLowerCase() : PLURAL[cat]}
          <Stars category={cat} size={16} />
        </h3>
        <ul className="divide-y divide-outline-variant/60 overflow-hidden rounded-3xl border border-outline-variant/70 bg-surface-card">
          {SLOTS.filter((slot) => SLOT_CATEGORY[slot] === cat).map((slot) => {
            const c = cards[slot] ? byId.get(cards[slot]!) : undefined;
            return (
              <li key={slot}>
                <button
                  type="button"
                  onClick={() => setPicking(slot)}
                  className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-on-surface/[0.03]"
                >
                  {c ? (
                    <CreaturePhoto creature={c} label={false} className="size-16 shrink-0 rounded-2xl" />
                  ) : (
                    <span
                      className={cx(
                        "flex size-16 shrink-0 items-center justify-center rounded-2xl border-2 border-dashed",
                        DASHED_THUMB[SLOT_CATEGORY[slot]],
                      )}
                      aria-hidden="true"
                    >
                      <Plus size={28} />
                    </span>
                  )}
                  <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                    <CategoryChip category={SLOT_CATEGORY[slot]} />
                    <span className={cx("text-xl", c ? "text-on-surface" : "text-on-surface-variant")}>
                      {c ? c.commonName : "Escolher carta"}
                    </span>
                  </span>
                  <span className="text-lg font-medium text-primary">{c ? "Trocar" : "Escolher"}</span>
                </button>
              </li>
            );
          })}
        </ul>
        </div>
        ))}
      </section>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-rara-bg px-4 py-3 text-rara-fg">
          {error}
        </p>
      )}

      {data.dive && <DeleteDive tripId={data.trip.id} diveId={data.dive.id} number={number} />}

      <div className="fixed inset-x-0 bottom-0 bg-surface/95 px-5 pb-5 pt-3 backdrop-blur">
        <div className="mx-auto max-w-lg">
          <Button className="w-full" onClick={() => submit()} disabled={pending}>
            {pending ? "Salvando…" : editing ? "Salvar alterações" : "Salvar e liberar cartas"}
          </Button>
          <p className="mt-2 text-center text-sm text-on-surface-variant">
            {editing
              ? "Dá para editar enquanto ninguém marcou nada neste mergulho."
              : "Ao salvar, as seis cartas aparecem para todos os participantes."}
          </p>
        </div>
      </div>

      {picking && (
        <PickCardSheet
          category={SLOT_CATEGORY[picking]}
          creatures={data.creatures.filter((c) => c.category === SLOT_CATEGORY[picking] || c.id === cards[picking])}
          current={cards[picking]}
          taken={new Set(SLOTS.filter((s) => s !== picking && cards[s]).map((s) => cards[s]!))}
          onClose={() => setPicking(null)}
          onConfirm={(id) => {
            setCards((prev) => ({ ...prev, [picking]: id }));
            setPicking(null);
            setError(null);
          }}
        />
      )}

    </main>
  );
}

function PickCardSheet({
  category,
  creatures,
  current,
  taken,
  onClose,
  onConfirm,
}: {
  category: Category;
  creatures: Creature[];
  current: number | null;
  /** Já escolhidos em outra carta deste mergulho. */
  taken: Set<number>;
  onClose: () => void;
  onConfirm: (id: number) => void;
}) {
  const [choice, setChoice] = useState<number | null>(current);
  return (
    <Sheet open onClose={onClose} title="Escolher carta" titleExtra={<CategoryChip category={category} />}>
      <p className="text-on-surface-variant">A marcação de uso é só um lembrete. Pode repetir à vontade.</p>
      <div className="-mx-3 mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <fieldset className="min-w-0">
        <legend className="sr-only">Criaturas da categoria {CATEGORY_LABEL[category]}</legend>
        {creatures.length === 0 && (
          <p className="px-3 py-4 text-on-surface-variant">Nenhuma criatura ativa nesta categoria. Cadastre no Catálogo.</p>
        )}
        {creatures.map((c) => (
          <label
            key={c.id}
            className={cx(
              "flex items-center gap-4 rounded-2xl px-3 py-3",
              taken.has(c.id)
                ? "cursor-not-allowed opacity-50"
                : choice === c.id
                  ? "cursor-pointer bg-surface-container"
                  : "cursor-pointer hover:bg-on-surface/[0.03]",
            )}
          >
            <CreaturePhoto creature={c} label={false} className="size-16 shrink-0 rounded-xl" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-lg leading-tight">{c.commonName}</span>
              {c.scientificName && <span className="italic text-on-surface-variant">{c.scientificName}</span>}
            </span>
            {taken.has(c.id) ? (
              <span className="shrink-0 rounded-lg bg-surface-container px-2.5 py-1 text-sm text-on-surface-variant">
                Já está neste mergulho
              </span>
            ) : c.usedIn.length > 0 && (
              <span className="shrink-0 rounded-lg bg-surface-container px-2.5 py-1 text-sm text-on-surface-variant">
                Usado no Mergulho {c.usedIn.join(", ")}
              </span>
            )}
            <input
              type="radio"
              name="pick"
              value={c.id}
              checked={choice === c.id}
              disabled={taken.has(c.id)}
              onChange={() => setChoice(c.id)}
              className="size-6 shrink-0 accent-primary"
            />
          </label>
        ))}
      </fieldset>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="text" onClick={onClose}>
          Cancelar
        </Button>
        <Button disabled={!choice} onClick={() => choice && onConfirm(choice)}>
          Confirmar
        </Button>
      </div>
    </Sheet>
  );
}

function DeleteDive({ tripId, diveId, number }: { tripId: number; diveId: number; number: number }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="text" className="mt-6 w-full text-error" onClick={() => setOpen(true)}>
        Excluir mergulho
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Excluir o Mergulho ${number}?`}>
        <p className="text-on-surface-variant">
          As cartas somem para os participantes e os mergulhos seguintes são renumerados.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-error">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="text" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await deleteDive(tripId, diveId);
                if (res?.error) setError(res.error);
              })
            }
          >
            Excluir
          </Button>
        </div>
      </Sheet>
    </>
  );
}
