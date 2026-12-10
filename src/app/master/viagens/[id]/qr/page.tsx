import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { requireMaster } from "@/lib/auth";
import { getTrip } from "@/lib/data";
import { APP_NAME } from "@/lib/config";
import { BackLink } from "@/components/ui";
import { Logo } from "@/components/brand/logo";

export const metadata = { title: `QR code · ${APP_NAME}` };

export default async function QrPage(props: PageProps<"/master/viagens/[id]/qr">) {
  await requireMaster();
  const trip = await getTrip(Number((await props.params).id));
  if (!trip) notFound();

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/v/${trip.joinCode}`;
  const svg = await QRCode.toString(url, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#181C20", light: "#FFFFFF" },
  });

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col bg-white px-5 pb-10 pt-6">
      <BackLink href={`/master/viagens/${trip.id}`} label={trip.name} />
      <Logo icon={52} text="text-[1.9rem]" className="mx-auto mt-4" />
      <h1 className="mt-5 text-center text-3xl">{trip.name}</h1>
      <p className="mt-1 text-center text-lg text-on-surface-variant">Aponte a câmera para entrar no jogo</p>
      <div
        className="mx-auto mt-6 w-full max-w-[420px] [&_svg]:h-auto [&_svg]:w-full"
        role="img"
        aria-label={`QR code para ${url}`}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <p className="mt-6 text-center text-on-surface-variant">Sem câmera? Acesse</p>
      <p className="break-all text-center text-xl font-medium">{url.replace(/^https?:\/\//, "")}</p>
    </main>
  );
}
