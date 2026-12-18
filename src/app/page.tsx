import Link from "next/link";
import { LogoStacked } from "@/components/brand/logo";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-brand-navy px-6 text-center text-white">
      <LogoStacked icon={128} text="text-[2.6rem]" dark />
      <p className="mt-6 max-w-xs text-lg text-white/75">
        Para entrar no jogo, leia o QR code que o divemaster/instrutor mostra no barco.
      </p>
      <Link
        href="/master"
        className="mt-12 inline-flex min-h-11 items-center rounded-full px-5 font-medium text-brand-sky hover:bg-white/10"
      >
        Sou o divemaster/instrutor
      </Link>
    </main>
  );
}
