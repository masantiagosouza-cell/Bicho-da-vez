import { MasterTopBar } from "./top-bar";

export default function MasterLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MasterTopBar />
      <div className="[&>main]:pt-2">{children}</div>
    </>
  );
}
