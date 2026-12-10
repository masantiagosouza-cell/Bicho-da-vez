import Link from "next/link";
import { Page, buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <Page className="pt-20 text-center">
      <h1 className="text-3xl">Página não encontrada</h1>
      <p className="mt-3 text-on-surface-variant">Confira o link ou leia o QR code de novo.</p>
      <Link href="/" className={buttonClass("text", "mt-8")}>
        Voltar ao início
      </Link>
    </Page>
  );
}
