import { APP_NAME } from "@/lib/config";
import { listDives, tripRanking } from "@/lib/data";
import { requireParticipant } from "@/lib/participant";
import { AutoRefresh } from "@/components/auto-refresh";
import { Avatar } from "@/components/avatar";
import { cx } from "@/components/ui";

export const metadata = { title: `Ranking · ${APP_NAME}` };

// Versão simples (etapa 2). O pódio e o resultado final chegam na etapa 3.
export default async function RankingPage(props: PageProps<"/v/[code]/ranking">) {
  const { code } = await props.params;
  const { trip, participant } = await requireParticipant(code);
  const [ranking, dives] = await Promise.all([tripRanking(trip.id), listDives(trip.id)]);

  return (
    <main className="mx-auto w-full max-w-lg px-5 pt-6">
      <AutoRefresh />
      <p className="text-sm font-medium uppercase tracking-wider text-on-surface-variant">
        {trip.name} · {dives.length} {dives.length === 1 ? "mergulho" : "mergulhos"}
      </p>
      <h1 className="text-3xl">Ranking</h1>
      <p className="mt-4 rounded-2xl bg-surface-container px-4 py-3 text-center text-on-surface-variant">
        Empate em pontos? Fica na frente quem viu mais raros.
      </p>
      <ol className="mt-4 flex flex-col gap-1">
        {ranking.map((r) => {
          const me = r.participantId === participant.id;
          return (
            <li
              key={r.participantId}
              className={cx("flex min-h-16 items-center gap-3 rounded-2xl px-4", me && "bg-primary-container")}
            >
              <span className="w-6 text-lg font-medium text-on-surface-variant">{r.position}</span>
              <Avatar seed={r.avatarSeed} size={44} />
              <span className={cx("min-w-0 flex-1 truncate text-lg", me && "font-bold")}>
                {me ? "Você" : r.displayName}
              </span>
              <span className="text-on-surface-variant">
                {r.rares} {r.rares === 1 ? "raro" : "raros"}
              </span>
              <span className="w-16 text-right text-lg font-medium">
                {r.points} {r.points === 1 ? "pt" : "pts"}
              </span>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
