import { TopBar } from "@/components/brand/logo";
import { getTripByCode } from "@/lib/data";
import { gamePath } from "@/lib/game";
import { BottomNav } from "./bottom-nav";

export default async function GameLayout(props: LayoutProps<"/v/[code]">) {
  const { code } = await props.params;
  const trip = await getTripByCode(code);
  const mode = trip?.mode ?? "mergulho";
  const home = trip ? gamePath(trip) : `/v/${code}/mergulhos`;
  return (
    <>
      <TopBar href={home} />
      <div className="pb-24 [&>main]:pt-2">{props.children}</div>
      <BottomNav code={code} mode={mode} />
    </>
  );
}
