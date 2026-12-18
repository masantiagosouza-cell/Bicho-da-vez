import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMaster } from "@/lib/auth";
import { getTrip, listDives, tripRanking } from "@/lib/data";
import { listActivity } from "@/lib/activity";
import { ActivityList } from "@/components/activity-list";
import { APP_NAME } from "@/lib/config";
import { BackLink, Card, Page, buttonClass } from "@/components/ui";
import { Plus } from "@/components/icons";
import { DeleteTripButton, TripStatusButton } from "./trip-status";

export async function generateMetadata(props: PageProps<"/master/viagens/[id]">) {
  const trip = await getTrip(Number((await props.params).id));
  return { title: `${trip?.name ?? "Viagem"} · ${APP_NAME}` };
}

export default async function TripPanel(props: PageProps<"/master/viagens/[id]">) {
  await requireMaster();
  const trip = await getTrip(Number((await props.params).id));
  if (!trip) notFound();
  const [dives, ranking, recent] = await Promise.all([listDives(trip.id), tripRanking(trip.id), listActivity({ tripId: trip.id, limit: 5 })]);
  const open = trip.status === "aberta";

  return (
    <Page className="flex min-h-dvh flex-col">
      <BackLink href="/master" label="Viagens" />
      <h1 className="mt-2 text-3xl">{trip.name}</h1>

      <Card className="mt-5 p-5">
        <div className="flex items-center justify-between">
          {open ? (
            <span className="rounded-lg bg-success-container px-3 py-1 text-sm font-medium text-on-success-container">
              Viagem aberta
            </span>
          ) : (
            <span className="rounded-lg bg-surface-container-high px-3 py-1 text-sm font-medium text-on-surface-variant">
              Viagem encerrada
            </span>
          )}
          <span className="text-on-surface-variant">
            {ranking.length} {ranking.length === 1 ? "participante" : "participantes"}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Link href={`/master/viagens/${trip.id}/qr`} className={buttonClass("tonal", "col-span-2 whitespace-nowrap px-2 text-[0.95rem]")}>
            Mostrar QR
          </Link>
          <Link href={`/master/viagens/${trip.id}/participantes`} className={buttonClass("outlined", "whitespace-nowrap px-2 text-[0.95rem]")}>
            Participantes
          </Link>
          <Link href={`/master/viagens/${trip.id}/ranking`} className={buttonClass("outlined", "whitespace-nowrap px-2 text-[0.95rem]")}>
            {open ? "Ranking" : "Resultado final"}
          </Link>
        </div>
      </Card>

      <h2 className="mt-8 text-xl">Mergulhos</h2>
      {dives.length === 0 && (
        <p className="mt-2 text-on-surface-variant">Nenhum mergulho ainda.</p>
      )}
      <ul className="mt-3 flex flex-col gap-3">
        {dives.map((d) => (
          <li key={d.id}>
            <Card className="flex items-center justify-between gap-3 py-4 pl-6 pr-3">
              <div className="min-w-0">
                <h3 className="text-lg font-medium">
                  Mergulho {d.number} · {d.siteName}
                </h3>
                <p className="text-on-surface-variant">
                  {d.cards.comum.commonName} · {d.cards.possivel.commonName} · {d.cards.rara.commonName}
                </p>
                {d.sightings > 0 && (
                  <p className="mt-1 text-sm text-on-surface-variant">
                    {d.sightings} {d.sightings === 1 ? "marcação" : "marcações"} · não editável
                  </p>
                )}
              </div>
              {open && d.sightings === 0 && (
                <Link
                  href={`/master/viagens/${trip.id}/mergulhos/${d.id}`}
                  className={buttonClass("text", "px-4")}
                  aria-label={`Editar mergulho ${d.number}`}
                >
                  Editar
                </Link>
              )}
            </Card>
          </li>
        ))}
      </ul>

      {open && (
        <>
          <Link
            href={`/master/viagens/${trip.id}/mergulhos/novo`}
            className="mt-3 flex min-h-16 items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-outline/60 text-lg font-medium text-primary hover:bg-primary/5"
          >
            <Plus />
            Adicionar mergulho
          </Link>
          <p className="mt-3 px-2 text-center text-sm text-on-surface-variant">
            Monte cada mergulho no barco, antes do briefing. As cartas ficam visíveis assim que você salvar.
          </p>
        </>
      )}

      <section className="mt-10" aria-labelledby="atividade-heading">
        <div className="mb-3 flex items-center justify-between gap-3 px-1">
          <h2 id="atividade-heading" className="text-xl">
            Atividade recente
          </h2>
          {recent.length > 0 && (
            <Link href={`/master/atividade?viagem=${trip.id}`} className={buttonClass("text", "-mr-3 px-3")}>
              Ver tudo
            </Link>
          )}
        </div>
        <ActivityList rows={recent} showTrip={false} />
      </section>

      <div className="mt-auto pt-10">
        <TripStatusButton tripId={trip.id} status={trip.status} />
        <DeleteTripButton tripId={trip.id} name={trip.name} />
      </div>
    </Page>
  );
}
