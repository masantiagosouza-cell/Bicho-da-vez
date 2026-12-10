import { TopBar } from "@/components/brand/logo";
import { BottomNav } from "./bottom-nav";

export default async function GameLayout(props: LayoutProps<"/v/[code]">) {
  const { code } = await props.params;
  return (
    <>
      <TopBar href={`/v/${code}/mergulhos`} />
      <div className="pb-24 [&>main]:pt-2">{props.children}</div>
      <BottomNav code={code} />
    </>
  );
}
