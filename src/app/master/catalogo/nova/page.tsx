import { requireMaster } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { CreatureForm } from "../creature-form";

export const metadata = { title: `Nova criatura · ${APP_NAME}` };

export default async function NewCreaturePage() {
  await requireMaster();
  return <CreatureForm creature={null} usage={0} />;
}
