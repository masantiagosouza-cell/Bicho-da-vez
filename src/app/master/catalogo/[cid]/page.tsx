import { notFound } from "next/navigation";
import { requireMaster } from "@/lib/auth";
import { creatureUsageCount, getCreature } from "@/lib/data";
import { APP_NAME } from "@/lib/config";
import { CreatureForm } from "../creature-form";

export const metadata = { title: `Editar criatura · ${APP_NAME}` };

export default async function EditCreaturePage(props: PageProps<"/master/catalogo/[cid]">) {
  await requireMaster();
  const id = Number((await props.params).cid);
  const creature = await getCreature(id);
  if (!creature) notFound();
  return <CreatureForm creature={creature} usage={await creatureUsageCount(id)} />;
}
