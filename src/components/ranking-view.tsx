import type { RankingRow } from "@/lib/data";
import { joinNames, podiumSteps, winners } from "@/lib/game";
import { Avatar } from "./avatar";
import { StarFilled } from "./icons";
import { cx } from "./ui";

const pts = (n: number) => `${n} ${n === 1 ? "pt" : "pts"}`;
const raros = (n: number) => `${n} ${n === 1 ? "raro" : "raros"}`;

const STEP = {
  1: { block: "h-52 bg-primary text-on-primary", avatar: 88, order: "order-2" },
  2: { block: "h-36 bg-primary-container text-on-primary-container", avatar: 64, order: "order-1" },
  3: { block: "h-28 bg-surface-container-high text-on-surface", avatar: 64, order: "order-3" },
} as const;

/**
 * Ranking da viagem: pódio dos 3 primeiros (empatados dividem o degrau),
 * lista dos demais e a linha de quem está olhando em destaque.
 */
export function RankingView({
  ranking,
  meId,
  closed,
}: {
  ranking: RankingRow[];
  meId?: number;
  closed: boolean;
}) {
  const steps = podiumSteps(ranking);
  const onPodium = new Set(steps.flatMap((s) => s.rows.map((r) => r.participantId)));
  const rest = ranking.filter((r) => !onPodium.has(r.participantId));
  const label = (r: RankingRow) => (r.participantId === meId ? "Você" : r.displayName);
  const me = ranking.find((r) => r.participantId === meId);
  const champs = winners(ranking);

  return (
    <>
      {closed && (
        <section className="mt-5 rounded-3xl bg-primary px-6 py-5 text-on-primary" aria-label="Resultado final">
          <p className="text-sm font-medium uppercase tracking-wider opacity-90">Resultado final</p>
          {champs.length > 0 ? (
            <p className="mt-1 text-2xl font-medium">
              1º lugar: {joinNames(champs.map(label))}
            </p>
          ) : (
            <p className="mt-1 text-2xl font-medium">Ninguém pontuou nesta viagem.</p>
          )}
          {me && champs.length > 0 && (
            <p className="mt-2 text-lg">
              {champs.some((c) => c.participantId === meId)
                ? champs.length > 1
                  ? "Parabéns! Você divide o 1º lugar."
                  : "Parabéns! Você venceu a viagem."
                : `Você ficou em ${me.position}º lugar, com ${pts(me.points)}.`}
            </p>
          )}
        </section>
      )}

      {steps.length > 0 ? (
        <section aria-label="Pódio" className="mt-8">
          <ol className="flex items-end gap-3">
            {[1, 2, 3].map((pos) => {
              const step = steps.find((s) => s.position === pos);
              const cfg = STEP[pos as 1 | 2 | 3];
              if (!step) return <li key={pos} className={cx("flex-1", cfg.order)} aria-hidden="true" />;
              const { rows } = step;
              const size = rows.length > 1 ? Math.round(cfg.avatar * 0.7) : cfg.avatar;
              return (
                <li key={pos} className={cx("flex min-w-0 flex-1 flex-col items-center text-center", cfg.order)}>
                  {pos === 1 && <StarFilled size={36} className="mb-1 text-star" />}
                  <div className="flex justify-center -space-x-3">
                    {rows.slice(0, 3).map((r) => (
                      <Avatar
                        key={r.participantId}
                        seed={r.avatarSeed}
                        size={size}
                        className={cx("ring-3", pos === 1 ? "ring-primary" : "ring-surface")}
                      />
                    ))}
                  </div>
                  <p className="mt-2 line-clamp-2 text-lg font-medium leading-tight">
                    {rows.length > 3
                      ? `${joinNames(rows.slice(0, 2).map(label))} e mais ${rows.length - 2}`
                      : joinNames(rows.map(label))}
                  </p>
                  <p className="text-on-surface-variant">
                    {pts(rows[0].points)} · {raros(rows[0].rares)}
                  </p>
                  <div
                    className={cx(
                      "mt-3 flex w-full items-center justify-center rounded-t-3xl text-4xl font-medium",
                      cfg.block,
                    )}
                    aria-label={`${pos}º lugar`}
                  >
                    {pos}
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="rounded-b-3xl bg-surface-container px-4 py-3 text-center text-on-surface-variant">
            Empate em pontos? Fica na frente quem viu mais raros.
          </p>
        </section>
      ) : (
        <p className="mt-6 rounded-3xl bg-surface-container px-6 py-6 text-center text-on-surface-variant">
          Ninguém pontuou ainda. O pódio aparece com o primeiro “Visto!”.
          <span className="mt-2 block text-sm">Empate em pontos? Fica na frente quem viu mais raros.</span>
        </p>
      )}

      {rest.length > 0 && (
        <ol className="mt-5 flex flex-col gap-1" aria-label="Demais posições">
          {rest.map((r) => {
            const mine = r.participantId === meId;
            return (
              <li
                key={r.participantId}
                className={cx("flex min-h-16 items-center gap-3 rounded-2xl px-4", mine && "bg-primary-container")}
              >
                <span className="w-7 text-lg font-medium text-on-surface-variant">{r.position}</span>
                <Avatar seed={r.avatarSeed} size={44} />
                <span className={cx("min-w-0 flex-1 truncate text-lg", mine && "font-bold")}>{label(r)}</span>
                <span className="text-on-surface-variant">{raros(r.rares)}</span>
                <span className="w-16 text-right text-lg font-medium">{pts(r.points)}</span>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
