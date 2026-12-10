import { avatarDataUri } from "@/lib/avatar";
import { cx } from "./ui";

export function Avatar({ seed, size = 40, className }: { seed: string; size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarDataUri(seed)}
      alt=""
      width={size}
      height={size}
      className={cx("shrink-0 rounded-full", className)}
    />
  );
}
