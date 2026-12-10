import Link from "next/link";
import { APP_NAME } from "@/lib/config";
import { Page, buttonClass } from "@/components/ui";

export default function Home() {
  return (
    <Page className="flex min-h-dvh flex-col justify-center text-center">
      <h1 className="text-4xl">{APP_NAME}</h1>
      <p className="mt-3 text-lg text-on-surface-variant">
        Para entrar no jogo, leia o QR code que o divemaster mostra no barco.
      </p>
      <Link href="/master" className={buttonClass("text", "mx-auto mt-10")}>
        Sou o divemaster
      </Link>
    </Page>
  );
}
