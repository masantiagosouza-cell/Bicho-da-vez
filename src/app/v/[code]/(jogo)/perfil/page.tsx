import Link from "next/link";
import { APP_NAME } from "@/lib/config";
import { requireParticipant } from "@/lib/participant";
import { Avatar } from "@/components/avatar";
import { Button, buttonClass } from "@/components/ui";
import { Book, Logout, Refresh } from "@/components/icons";
import { changeAvatar, leaveDevice } from "../../../actions";

export const metadata = { title: `Perfil · ${APP_NAME}` };

export default async function ProfilePage(props: PageProps<"/v/[code]/perfil">) {
  const { code } = await props.params;
  const { trip, participant } = await requireParticipant(code);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col items-center px-5 pt-10 text-center">
      <Avatar seed={participant.avatarSeed} size={120} />
      <form action={changeAvatar.bind(null, trip.joinCode)}>
        <button
          type="submit"
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-lg font-medium text-primary hover:bg-primary/5"
        >
          <Refresh size={22} />
          Trocar avatar
        </button>
      </form>
      <h1 className="mt-4 text-3xl">
        {participant.firstName} {participant.lastName}
      </h1>
      <p className="mt-1 text-on-surface-variant">{trip.name}</p>

      <div className="mt-10 flex w-full flex-col gap-3">
        <Link href={`/v/${trip.joinCode}/como-funciona`} className={buttonClass("tonal", "w-full")}>
          <Book size={20} />
          Como funciona
        </Link>
        <form action={leaveDevice.bind(null, trip.joinCode)}>
          <Button type="submit" variant="outlined" className="w-full">
            <Logout size={20} />
            Sair deste celular
          </Button>
        </form>
        <p className="text-sm text-on-surface-variant">
          Seus pontos não se perdem. Para voltar, entre com o mesmo nome e sobrenome.
        </p>
      </div>
    </main>
  );
}
