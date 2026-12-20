import { notFound, redirect } from "next/navigation";
import { APP_NAME } from "@/lib/config";
import { gamePath } from "@/lib/game";
import { getSession } from "@/lib/participant";
import { LogoStacked } from "@/components/brand/logo";
import { JoinForm } from "./join-form";

export async function generateMetadata(props: PageProps<"/v/[code]">) {
  const { trip } = await getSession((await props.params).code);
  return { title: trip ? `${trip.name} · ${APP_NAME}` : APP_NAME };
}

export default async function JoinPage(props: PageProps<"/v/[code]">) {
  const { trip, participant } = await getSession((await props.params).code);
  if (!trip) notFound();
  if (participant) redirect(trip.status === "encerrada" ? `/v/${trip.joinCode}/ranking` : gamePath(trip));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-6 pb-8 pt-12">
      <LogoStacked icon={88} text="text-3xl" />
      <h1 className="mt-8 text-center text-3xl font-medium">{trip.name}</h1>
      <p className="mt-3 text-center text-lg text-on-surface-variant">
        {trip.status === "aberta"
          ? "Entre no jogo da viagem e some pontos a cada bicho que sua dupla encontrar."
          : "Esta viagem já foi encerrada. Entre com seu nome para ver o resultado."}
      </p>
      <JoinForm code={trip.joinCode} />
    </main>
  );
}
