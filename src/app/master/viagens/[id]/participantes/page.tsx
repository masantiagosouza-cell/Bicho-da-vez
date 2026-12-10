import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMaster } from "@/lib/auth";
import { getTrip, tripRanking } from "@/lib/data";
import { APP_NAME } from "@/lib/config";
import { AutoRefresh } from "@/components/auto-refresh";
import { Avatar } from "@/components/avatar";
import { BackLink, Page } from "@/components/ui";
import { AddParticipant } from "./add-participant";

export const metadata = { title: `Participantes · ${APP_NAME}` };

export default async function ParticipantsPage(props: PageProps<"/master/viagens/[id]/participantes">) {
  await requireMaster();
  const trip = await getTrip(Number((await props.params).id));
  if (!trip) notFound();
  const ranking = await tripRanking(trip.id);
  const people = [...ranking].sort((a, b) =>
    `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, "pt-BR"),
  );

  return (
    <Page>
      <AutoRefresh seconds={20} />
      <BackLink href={`/master/viagens/${trip.id}`} label={trip.name} />
      <h1 className="mt-2 text-3xl">Participantes</h1>
      <p className="mt-1 text-on-surface-variant">
        {people.length} {people.length === 1 ? "pessoa" : "pessoas"}. Toque em alguém para renomear, remover ou marcar
        por quem está sem celular.
      </p>

      {trip.status === "aberta" && <AddParticipant tripId={trip.id} />}

      <ul className="mt-4 divide-y divide-outline-variant/60 overflow-hidden rounded-3xl border border-outline-variant/70 bg-surface-card">
        {people.map((p) => (
          <li key={p.participantId}>
            <Link
              href={`/master/viagens/${trip.id}/participantes/${p.participantId}`}
              className="flex min-h-16 items-center gap-3 px-4 py-2 hover:bg-on-surface/[0.03]"
            >
              <Avatar seed={p.avatarSeed} size={44} />
              <span className="min-w-0 flex-1 truncate text-lg">
                {p.firstName} {p.lastName}
              </span>
              <span className="text-on-surface-variant">{p.points} pts</span>
            </Link>
          </li>
        ))}
        {people.length === 0 && (
          <li className="px-4 py-5 text-on-surface-variant">
            Ninguém entrou ainda. Mostre o QR code no barco.
          </li>
        )}
      </ul>
    </Page>
  );
}
