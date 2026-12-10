import { requireMaster } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { loadDiveEditor } from "../load";
import { DiveForm } from "../dive-form";

export const metadata = { title: `Editar mergulho · ${APP_NAME}` };

export default async function EditDivePage(props: PageProps<"/master/viagens/[id]/mergulhos/[diveId]">) {
  await requireMaster();
  const { id, diveId } = await props.params;
  const data = await loadDiveEditor(Number(id), Number(diveId));
  return <DiveForm data={data} />;
}
