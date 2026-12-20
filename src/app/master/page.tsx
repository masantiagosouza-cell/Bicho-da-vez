import Link from "next/link";
import { listTrips } from "@/lib/data";
import { joinNames } from "@/lib/game";
import { requireMaster } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { Card, Page, StatusChip } from "@/components/ui";
import { Book, History } from "@/components/icons";
import { NewTripButton } from "./new-trip";

export const metadata = { title: `Viagens · ${APP_NAME}` };

export default async function TripsPage() {
  await requireMaster();
  const trips = await listTrips();

  return (
    <Page>
      <div>
        <h1 className="text-3xl">Viagens</h1>
        <div className="-ml-3 mt-1 flex flex-wrap items-center">
          <Link
            href="/master/atividade"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-medium text-primary hover:bg-primary/5"
          >
            <History size={20} />
            Atividade
          </Link>
          <Link
            href="/master/catalogo"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-medium text-primary hover:bg-primary/5"
          >
            <Book size={20} />
            Catálogo
          </Link>
        </div>
      </div>

      <ul className="mt-6 flex flex-col gap-3">
        {trips.map((t) => (
          <li key={t.id}>
            <Link href={`/master/viagens/${t.id}`} className="block rounded-3xl focus-visible:outline-3 focus-visible:outline-primary">
              <Card className="flex items-center justify-between gap-3 px-6 py-4 hover:bg-surface-container/50">
                <div className="min-w-0">
                  <h2 className="truncate text-xl">{t.name}</h2>
                  <p className="text-on-surface-variant">
                    {t.mode === "viagem" ? "Viagem toda" : `${t.dives} ${t.dives === 1 ? "mergulho" : "mergulhos"}`} ·{" "}
                    {t.status === "encerrada"
                      ? t.champions.length === 0
                        ? "sem pontuação"
                        : `1º lugar: ${joinNames(t.champions)}`
                      : `${t.participants} ${t.participants === 1 ? "participante" : "participantes"}`}
                  </p>
                </div>
                <StatusChip status={t.status} />
              </Card>
            </Link>
          </li>
        ))}
      </ul>

      {trips.length === 0 && (
        <p className="mt-6 text-on-surface-variant">Nenhuma viagem ainda. Crie a primeira.</p>
      )}

      <NewTripButton />
    </Page>
  );
}
