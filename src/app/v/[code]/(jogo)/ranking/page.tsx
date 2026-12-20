import { APP_NAME } from "@/lib/config";
import { listDives, tripRanking } from "@/lib/data";
import { requireParticipant } from "@/lib/participant";
import { AutoRefresh } from "@/components/auto-refresh";
import { RankingView } from "@/components/ranking-view";

export const metadata = { title: `Ranking · ${APP_NAME}` };

export default async function RankingPage(props: PageProps<"/v/[code]/ranking">) {
  const { code } = await props.params;
  const { trip, participant } = await requireParticipant(code);
  const [ranking, dives] = await Promise.all([tripRanking(trip.id), listDives(trip.id)]);

  return (
    <main className="mx-auto w-full max-w-lg px-4 pt-6">
      {trip.status === "aberta" && <AutoRefresh />}
      <p className="text-sm font-medium uppercase tracking-wider text-on-surface-variant">
        {trip.name}
        {trip.mode === "mergulho" && ` · ${dives.length} ${dives.length === 1 ? "mergulho" : "mergulhos"}`}
      </p>
      <h1 className="text-3xl">Ranking</h1>
      <RankingView ranking={ranking} meId={participant.id} closed={trip.status === "encerrada"} />
    </main>
  );
}
