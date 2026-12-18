import { groupByDay, timeLabel } from "@/lib/when";

type Row = { id: number; at: Date; staffName: string; text: string; tripName: string | null };

/** Lista do que o staff fez, agrupada por dia, do mais recente para o mais antigo. */
export function ActivityList({ rows, showTrip }: { rows: Row[]; showTrip: boolean }) {
  if (!rows.length) return <p className="mt-3 px-1 text-on-surface-variant">Nada registrado ainda.</p>;
  return (
    <div className="flex flex-col gap-5">
      {groupByDay(rows).map((g) => (
        <section key={g.label}>
          <h3 className="mb-2 px-1 text-sm font-medium uppercase tracking-wider text-on-surface-variant">{g.label}</h3>
          <ol className="overflow-hidden rounded-3xl border border-outline-variant/70 bg-surface-card">
            {g.rows.map((r) => (
              <li key={r.id} className="flex gap-3 border-b border-outline-variant/50 px-4 py-3 last:border-b-0">
                <time className="w-11 shrink-0 pt-px text-sm tabular-nums text-on-surface-variant">{timeLabel(r.at)}</time>
                <p className="min-w-0">
                  <span className="font-medium">{r.staffName}</span> {r.text}
                  {showTrip && r.tripName && <span className="block text-sm text-on-surface-variant">{r.tripName}</span>}
                </p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
