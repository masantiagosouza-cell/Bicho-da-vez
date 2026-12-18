import { requireParticipant } from "@/lib/participant";
import { APP_NAME } from "@/lib/config";
import { Button } from "@/components/ui";
import { Check, Users, Waves } from "@/components/icons";
import { Logo } from "@/components/brand/logo";
import { finishIntro } from "../../actions";

export const metadata = { title: `Como funciona · ${APP_NAME}` };

const STEPS = [
  { icon: Waves, title: "Veja as cartas do mergulho", text: "No briefing, o divemaster/instrutor mostra 3 bichos: um comum, um possível e um raro." },
  { icon: Users, title: "Procure com sua dupla", text: "Só vale se vocês dois viram juntos. Na dúvida, chama a dupla." },
  { icon: Check, title: "Marque o que viram", text: "De volta ao barco, toque em “Visto?”. Comum vale 1 estrela, possível 2 e raro 3." },
];

export default async function HowItWorks(props: PageProps<"/v/[code]/como-funciona">) {
  const { code } = await props.params;
  const { participant } = await requireParticipant(code);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-6 pb-8 pt-8">
      <Logo icon={44} text="text-2xl" />
      <p className="mt-8 text-sm font-medium uppercase tracking-wider text-on-surface-variant">Olá, {participant.firstName}</p>
      <h1 className="mt-1 text-3xl">Como funciona</h1>
      <ol className="mt-8 flex flex-col gap-6">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={i} className="flex gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
              <Icon size={24} />
            </span>
            <span>
              <span className="block text-lg font-medium">
                {i + 1}. {title}
              </span>
              <span className="text-on-surface-variant">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-8 rounded-2xl bg-surface-container px-4 py-3 text-on-surface-variant">
        Quem somar mais pontos ganha. No empate, fica na frente quem viu mais raros.
      </p>
      <form action={finishIntro.bind(null, code)} className="mt-auto pt-10">
        <Button type="submit" className="min-h-14 w-full text-lg">
          Bora mergulhar
        </Button>
      </form>
    </main>
  );
}
