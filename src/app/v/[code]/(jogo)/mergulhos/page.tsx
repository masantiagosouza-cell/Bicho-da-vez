import Link from "next/link";
import { redirect } from "next/navigation";
import { APP_NAME } from "@/lib/config";
import { SLOT_CATEGORY, gamePath, slotPoints } from "@/lib/game";
import type { Slot } from "@/db/schema";
import { listDives } from "@/lib/data";
import { participantMarks } from "@/lib/sightings";
import { requireParticipant } from "@/lib/participant";
import { AutoRefresh } from "@/components/auto-refresh";
import { DiveCard } from "@/components/dive-card";
import { cx } from "@/components/ui";
import { StarFilled, Users } from "@/components/icons";
import { toggleSighting } from "../../../actions";

export const metadata = { title: `Mergulhos · ${APP_NAME}` };

export default async function DivesPage(props: PageProps<"/v/[code]/mergulhos">) {
  const { code } = await props.params;
  const { trip, participant } = await requireParticipant(code);
  if (trip.mode === "viagem") redirect(gamePath(trip));
  const [dives, marks] = await Promise.all([listDives(trip.id), participantMarks(participant.id)]);
  const markSet = new Set(marks);
  const points = marks.reduce((s, m) => s + slotPoints(m.split(":")[1] as Slot), 0);
  const locked = trip.status === "encerrada";

  const wanted = Number((await props.searchParams).n);
  const dive = dives.find((d) => d.number === wanted) ?? dives.at(-1);

  return (
    <main className="mx-auto w-full max-w-lg px-4 pt-6">
      <AutoRefresh />
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium uppercase tracking-wider text-on-surface-variant">{trip.name}</p>
          <h1 className="text-3xl">Mergulhos</h1>
        </div>
        <p
          className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary-container px-4 py-2 text-lg font-medium text-on-primary-container"
          aria-label={`Você tem ${points} ${points === 1 ? "ponto" : "pontos"}`}
        >
          <StarFilled size={22} className="text-star" />
          {points} {points === 1 ? "pt" : "pts"}
        </p>
      </header>

      {locked && (
        <Link
          href={`/v/${trip.joinCode}/ranking`}
          className="mt-5 flex items-center justify-between gap-3 rounded-3xl bg-primary px-5 py-4 text-on-primary"
        >
          <span>
            <span className="block text-lg font-medium">A viagem foi encerrada</span>
            <span className="opacity-90">Veja o pódio final e a sua posição.</span>
          </span>
          <span aria-hidden="true" className="text-2xl">
            ›
          </span>
        </Link>
      )}

      {!dive ? (
        <section className="mt-10 rounded-3xl bg-surface-container px-6 py-10 text-center">
          <h2 className="text-xl">Nenhum mergulho ainda</h2>
          <p className="mt-2 text-on-surface-variant">
            As cartas aparecem aqui assim que o staff montar o mergulho, no barco, antes do briefing.
          </p>
          <Link href={`/v/${trip.joinCode}/ranking`} className="mt-5 inline-block font-medium text-primary underline">
            Ver o ranking
          </Link>
        </section>
      ) : (
        <>
          <nav aria-label="Escolher mergulho" className="-mx-4 mt-5 overflow-x-auto px-4">
            <ul className="flex gap-2">
              {dives.map((d) => {
                const on = d.id === dive.id;
                return (
                  <li key={d.id}>
                    <Link
                      href={`/v/${trip.joinCode}/mergulhos?n=${d.number}`}
                      replace
                      scroll={false}
                      aria-current={on ? "page" : undefined}
                      aria-label={`Mergulho ${d.number}`}
                      className={cx(
                        "inline-flex min-h-12 min-w-12 items-center justify-center whitespace-nowrap rounded-xl px-4 text-lg",
                        on
                          ? "bg-primary-container font-medium text-on-primary-container"
                          : "border border-outline-variant text-on-surface-variant",
                      )}
                    >
                      {on || dives.length <= 2 ? `Mergulho ${d.number}` : d.number}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <h2 className="mt-6 text-xl font-medium">
            {dive.siteName} · Mergulho {dive.number}
          </h2>
          <p className="text-on-surface-variant">
            {locked ? "Viagem encerrada. Os registros estão travados." : "Marque o que você viu neste mergulho."}
          </p>

          {!locked && (
            <p className="mt-4 flex items-center gap-4 rounded-2xl bg-surface-container px-5 py-4 text-on-surface-variant">
              <Users size={28} className="shrink-0 text-primary" />
              Só vale se vocês dois viram juntos. Na dúvida, confirme com a dupla.
            </p>
          )}

          <ul className="mt-4 flex flex-col gap-3">
            {dive.slots.map((slot) => (
              <DiveCard
                key={`${dive.id}-${slot}`}
                slot={SLOT_CATEGORY[slot]}
                creature={dive.cards[slot]!}
                seen={markSet.has(`${dive.id}:${slot}`)}
                locked={locked}
                onToggle={toggleSighting.bind(null, trip.joinCode, dive.id, slot)}
              />
            ))}
          </ul>

          <p className="mt-5 text-center text-on-surface-variant">
            {locked ? "Confira o resultado final no Ranking." : "Você pode editar até o staff encerrar a viagem."}
          </p>
        </>
      )}
    </main>
  );
}
