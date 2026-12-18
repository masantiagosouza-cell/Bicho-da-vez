import { APP_NAME } from "@/lib/config";
import { Page } from "@/components/ui";
import { LogoStacked } from "@/components/brand/logo";
import { LoginForm } from "./login-form";

export const metadata = { title: `Entrar · ${APP_NAME}` };

export default function LoginPage() {
  return (
    <Page className="pt-16">
      <LogoStacked icon={72} text="text-3xl" />
      <p className="mb-8 mt-3 text-center text-sm font-medium uppercase tracking-wider text-on-surface-variant">
        Painel do divemaster/instrutor
      </p>
      <LoginForm />
    </Page>
  );
}
