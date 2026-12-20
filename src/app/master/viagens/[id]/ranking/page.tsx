import { notFound } from "next/navigation";
import { requireMaster } from "@/lib/auth";
import { getTrip, listDives, tripRanking } from "@/lib/data";
import { APP_NAME } from "@/lib/config";
import { AutoRefresh } from "@/components/auto-refresh";
import { RankingView } from "@/components/ranking-view";
import { BackLink } from "@/components/ui";

export const metadata = { title: `Ranking · ${APP_NAME}` };

export default async function MasterRankingPage(props: PageProps<"/master/viagens/[id]/ranking">) {
  await requireMaster();
  const trip = await getTrip(Number((await props.params).id));
  if (!trip) notFound();
  const [ranking, dives] = await Promise.all([tripRanking(trip.id), listDives(trip.id)]);

  return (
    <main className="mx-auto w-full max-w-lg px-4 pb-10 pt-6">
      {trip.status === "aberta" && <AutoRefresh seconds={20} />}
      <BackLink href={`/master/viagens/${trip.id}`} label={trip.name} />
      <p className="mt-2 text-sm font-medium uppercase tracking-wider text-on-surface-variant">
        {ranking.length} {ranking.length === 1 ? "participante" : "participantes"} ·{" "}
        {trip.mode === "viagem" ? "viagem toda" : `${dives.length} ${dives.length === 1 ? "mergulho" : "mergulhos"}`}
      </p>
      <h1 className="text-3xl">Ranking</h1>
      <RankingView ranking={ranking} closed={trip.status === "encerrada"} />
    </main>
  );
}
