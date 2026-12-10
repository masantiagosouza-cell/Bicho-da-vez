import { APP_NAME } from "@/lib/config";
import { Page } from "@/components/ui";
import { LoginForm } from "./login-form";

export const metadata = { title: `Entrar · ${APP_NAME}` };

export default function LoginPage() {
  return (
    <Page className="pt-16">
      <p className="text-sm font-medium uppercase tracking-wider text-on-surface-variant">Painel do divemaster</p>
      <h1 className="mb-8 text-3xl">{APP_NAME}</h1>
      <LoginForm />
    </Page>
  );
}
