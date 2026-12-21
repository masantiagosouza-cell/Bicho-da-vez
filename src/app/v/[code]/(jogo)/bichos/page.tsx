import Link from "next/link";
import { redirect } from "next/navigation";
import { APP_NAME } from "@/lib/config";
import { SLOT_POINTS, gamePath } from "@/lib/game";
import { listTripCreatures } from "@/lib/data";
import { participantCreatureMarks } from "@/lib/sightings";
import { requireParticipant } from "@/lib/participant";
import { AutoRefresh } from "@/components/auto-refresh";
import { CreatureBrowser } from "@/components/creature-browser";
import { StarFilled, Users } from "@/components/icons";
import { toggleCreature } from "../../../actions";

export const metadata = { title: `Bichos · ${APP_NAME}` };

/** Modo "viagem toda": todos os bichos valem a viagem inteira, cada um uma vez. */
export default async function CreaturesPage(props: PageProps<"/v/[code]/bichos">) {
  const { code } = await props.params;
  const { trip, participant } = await requireParticipant(code);
  if (trip.mode !== "viagem") redirect(gamePath(trip));
  const [creatures, marks] = await Promise.all([listTripCreatures(trip.id), participantCreatureMarks(participant.id)]);
  const marked = new Set(marks);
  const points = creatures.filter((c) => marked.has(c.id)).reduce((s, c) => s + SLOT_POINTS[c.category], 0);
  const locked = trip.status === "encerrada";

  return (
    <main className="mx-auto w-full max-w-lg px-4 pt-6">
      <AutoRefresh />
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium uppercase tracking-wider text-on-surface-variant">{trip.name}</p>
          <h1 className="text-3xl">Bichos</h1>
        </div>
        <p
          className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary-container px-4 py-2 text-lg font-medium text-on-primary-container"
          aria-label={`Você tem ${points} ${points === 1 ? "ponto" : "pontos"}`}
        >
          <StarFilled size={22} className="text-star" />
          {points} {points === 1 ? "pt" : "pts"}
        </p>
      </header>

      {locked ? (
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
      ) : (
        <>
          <p className="mt-2 text-on-surface-variant">
            Todos valem a viagem inteira. Toque na foto para ver a ficha do bicho.
          </p>
          <p className="mt-4 flex items-center gap-4 rounded-2xl bg-surface-container px-5 py-4 text-on-surface-variant">
            <Users size={28} className="shrink-0 text-primary" />
            Só vale se vocês dois viram juntos. Na dúvida, confirme com a dupla.
          </p>
        </>
      )}

      {creatures.length === 0 ? (
        <p className="mt-10 rounded-3xl bg-surface-container px-6 py-10 text-center text-on-surface-variant">
          O catálogo ainda está vazio. Avise o staff.
        </p>
      ) : (
        <div className="mt-3">
          <CreatureBrowser
            creatures={creatures}
            markedIds={marks}
            locked={locked}
            toggle={toggleCreature.bind(null, trip.joinCode)}
          />
        </div>
      )}

      <p className="mt-6 text-center text-on-surface-variant">
        {locked ? "Confira o resultado final no Ranking." : "Você pode editar até o staff encerrar a viagem."}
      </p>
    </main>
  );
}
