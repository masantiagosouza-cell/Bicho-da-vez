import { notFound } from "next/navigation";
import { requireMaster } from "@/lib/auth";
import { listActivity, listStaffSessions } from "@/lib/activity";
import { getTrip } from "@/lib/data";
import { APP_NAME } from "@/lib/config";
import { whenLabel } from "@/lib/when";
import { BackLink, Page } from "@/components/ui";
import { AutoRefresh } from "@/components/auto-refresh";
import { ActivityList } from "@/components/activity-list";

export const metadata = { title: `Atividade · ${APP_NAME}` };

const LIMIT = 200;

export default async function ActivityPage(props: PageProps<"/master/atividade">) {
  const me = await requireMaster();
  const tripParam = (await props.searchParams).viagem;
  const trip = tripParam ? await getTrip(Number(tripParam)) : null;
  if (tripParam && !trip) notFound();

  const [rows, sessions] = await Promise.all([
    listActivity({ tripId: trip?.id, limit: LIMIT }),
    trip ? Promise.resolve([]) : listStaffSessions(),
  ]);

  return (
    <Page>
      <AutoRefresh />
      {trip ? (
        <BackLink href={`/master/viagens/${trip.id}`} label={trip.name} />
      ) : (
        <BackLink href="/master" label="Viagens" />
      )}
      <h1 className="mt-2 text-3xl">Atividade</h1>
      <p className="mt-1 text-on-surface-variant">
        {trip ? "O que o staff fez nesta viagem." : "Quem entrou no painel e o que fez."}
      </p>

      {!trip && (
        <section className="mt-6" aria-labelledby="quem-heading">
          <h2 id="quem-heading" className="mb-2 px-1 text-lg font-medium">
            Conectados
          </h2>
          {sessions.length === 0 ? (
            <p className="px-1 text-on-surface-variant">Ninguém conectado.</p>
          ) : (
            <ul className="overflow-hidden rounded-3xl border border-outline-variant/70 bg-surface-card">
              {sessions.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 border-b border-outline-variant/50 px-4 py-3 last:border-b-0">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {s.name}
                      {s.id === me.sessionId && <span className="font-normal text-on-surface-variant"> (você)</span>}
                    </span>
                    <span className="text-sm text-on-surface-variant">{s.device ?? "Aparelho desconhecido"}</span>
                  </span>
                  <span className="shrink-0 text-right text-sm text-on-surface-variant">
                    último acesso
                    <br />
                    {whenLabel(s.lastSeenAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 px-1 text-sm text-on-surface-variant">
            Cada aparelho que entrou com a senha nos últimos 30 dias. Para desconectar todos, troque a senha na Vercel.
          </p>
        </section>
      )}

      <section className="mt-8" aria-labelledby="acoes-heading">
        <h2 id="acoes-heading" className="mb-3 px-1 text-lg font-medium">
          {trip ? "Ações" : "Ações recentes"}
        </h2>
        <ActivityList rows={rows} showTrip={!trip} />
        {rows.length === LIMIT && (
          <p className="mt-3 px-1 text-sm text-on-surface-variant">Mostrando as {LIMIT} ações mais recentes.</p>
        )}
      </section>
    </Page>
  );
}
