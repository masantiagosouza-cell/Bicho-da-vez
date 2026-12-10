import { requireMaster } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { loadDiveEditor } from "../load";
import { DiveForm } from "../dive-form";

export const metadata = { title: `Novo mergulho · ${APP_NAME}` };

export default async function NewDivePage(props: PageProps<"/master/viagens/[id]/mergulhos/novo">) {
  await requireMaster();
  const data = await loadDiveEditor(Number((await props.params).id));
  return <DiveForm data={data} />;
}
