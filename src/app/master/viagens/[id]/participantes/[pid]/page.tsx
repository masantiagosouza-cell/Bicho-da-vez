import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { participants } from "@/db/schema";
import { requireMaster } from "@/lib/auth";
import { getTrip, listDives, listTripCreatures, tripRanking } from "@/lib/data";
import { participantCreatureMarks, participantMarks } from "@/lib/sightings";
import { APP_NAME } from "@/lib/config";
import { SLOT_CATEGORY } from "@/lib/game";
import { masterToggleCreature, masterToggleSighting } from "@/app/master/actions";
import { CreatureChecklist } from "@/components/creature-checklist";
import { Avatar } from "@/components/avatar";
import { DiveCard } from "@/components/dive-card";
import { BackLink, Page } from "@/components/ui";
import { ParticipantAdmin } from "./participant-admin";

export const metadata = { title: `Participante · ${APP_NAME}` };

export default async function ParticipantPage(props: PageProps<"/master/viagens/[id]/participantes/[pid]">) {
  await requireMaster();
  const { id, pid } = await props.params;
  const trip = await getTrip(Number(id));
  if (!trip) notFound();
  const [p] = await db
    .select()
    .from(participants)
    .where(and(eq(participants.id, Number(pid)), eq(participants.tripId, trip.id)));
  if (!p) notFound();
  const byDive = trip.mode === "mergulho";
  const [dives, marks, creatures, creatureMarks, ranking] = await Promise.all([
    byDive ? listDives(trip.id) : Promise.resolve([]),
    byDive ? participantMarks(p.id) : Promise.resolve([]),
    byDive ? Promise.resolve([]) : listTripCreatures(trip.id),
    byDive ? Promise.resolve([]) : participantCreatureMarks(p.id),
    tripRanking(trip.id),
  ]);
  const markSet = new Set(marks);
  const row = ranking.find((r) => r.participantId === p.id);
  const locked = trip.status === "encerrada";

  return (
    <Page>
      <BackLink href={`/master/viagens/${trip.id}/participantes`} label="Participantes" />
      <div className="mt-3 flex items-center gap-4">
        <Avatar seed={p.avatarSeed} size={64} />
        <div className="min-w-0">
          <h1 className="truncate text-3xl">
            {p.firstName} {p.lastName}
          </h1>
          <p className="text-on-surface-variant">
            {row?.points ?? 0} pts · {row?.rares ?? 0} {row?.rares === 1 ? "raro" : "raros"} · {row?.position ?? "-"}º lugar
          </p>
        </div>
      </div>

      <h2 className="mt-8 text-xl">Avistamentos</h2>
      <p className="text-on-surface-variant">
        {locked ? "Viagem encerrada: reabra para alterar." : "Marque aqui por quem está sem celular."}
      </p>
      {!byDive && (
        <CreatureChecklist
          compact
          creatures={creatures}
          marked={new Set(creatureMarks)}
          locked={locked}
          toggle={(cid) => masterToggleCreature.bind(null, p.id, cid)}
        />
      )}
      {byDive && dives.length === 0 && <p className="mt-3 text-on-surface-variant">Nenhum mergulho ainda.</p>}
      {dives.map((d) => (
        <section key={d.id} className="mt-5" aria-label={`Mergulho ${d.number}`}>
          <h3 className="mb-2 font-medium">
            Mergulho {d.number} · {d.siteName}
          </h3>
          <ul className="flex flex-col gap-2">
            {d.slots.map((slot) => (
              <DiveCard
                key={slot}
                slot={SLOT_CATEGORY[slot]}
                creature={d.cards[slot]!}
                seen={markSet.has(`${d.id}:${slot}`)}
                locked={locked}
                onToggle={masterToggleSighting.bind(null, p.id, d.id, slot)}
              />
            ))}
          </ul>
        </section>
      ))}

      {!locked && <ParticipantAdmin participantId={p.id} firstName={p.firstName} lastName={p.lastName} />}
    </Page>
  );
}
