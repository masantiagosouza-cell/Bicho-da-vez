import Link from "next/link";
import { listTrips } from "@/lib/data";
import { requireMaster } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { Card, Page, StatusChip } from "@/components/ui";
import { Book, Logout } from "@/components/icons";
import { createDemo, logout } from "./actions";
import { NewTripButton } from "./new-trip";

export const metadata = { title: `Viagens · ${APP_NAME}` };

export default async function TripsPage() {
  await requireMaster();
  const trips = await listTrips();

  return (
    <Page>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-wider text-on-surface-variant">Painel do divemaster</p>
          <h1 className="text-3xl">Viagens</h1>
        </div>
        <div className="flex items-center">
          <Link
            href="/master/catalogo"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-medium text-primary hover:bg-primary/5"
          >
            <Book size={20} />
            Catálogo
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="inline-flex size-11 items-center justify-center rounded-full text-on-surface-variant hover:bg-on-surface/5"
              aria-label="Sair do painel"
              title="Sair"
            >
              <Logout size={20} />
            </button>
          </form>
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
                    {t.dives} {t.dives === 1 ? "mergulho" : "mergulhos"} ·{" "}
                    {t.status === "encerrada"
                      ? t.champions.length === 0
                        ? "sem pontuação"
                        : `${t.champions.length > 1 ? "campeões" : "campeão"}: ${t.champions.join(", ")}`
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

      <form action={createDemo} className="mt-8 text-center">
        <button type="submit" className="min-h-11 rounded-full px-4 font-medium text-primary hover:bg-primary/5">
          Criar viagem de demonstração
        </button>
        <p className="text-sm text-on-surface-variant">
          Com 3 mergulhos e 9 participantes fictícios, para testar. Depois é só excluir.
        </p>
      </form>
    </Page>
  );
}
