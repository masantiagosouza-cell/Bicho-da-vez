import { BottomNav } from "./bottom-nav";

export default async function GameLayout(props: LayoutProps<"/v/[code]">) {
  const { code } = await props.params;
  return (
    <>
      <div className="pb-24">{props.children}</div>
      <BottomNav code={code} />
    </>
  );
}
