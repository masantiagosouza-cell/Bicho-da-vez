/** Datas no fuso do Brasil (o servidor roda em UTC). */
const TZ = "America/Sao_Paulo";
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ }); // 2026-12-18

export function timeLabel(d: Date) {
  return d.toLocaleTimeString("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
}

/** "Hoje", "Ontem" ou "qui., 18/12". */
export function dayLabel(d: Date, now = new Date()) {
  const k = dayKey(d);
  if (k === dayKey(now)) return "Hoje";
  if (k === dayKey(new Date(now.getTime() - 86_400_000))) return "Ontem";
  return d.toLocaleDateString("pt-BR", { timeZone: TZ, weekday: "short", day: "2-digit", month: "2-digit" });
}

/** "hoje 09:42", "ontem 18:10", "qui., 18/12 09:42". */
export function whenLabel(d: Date, now = new Date()) {
  const day = dayLabel(d, now);
  return `${day === "Hoje" || day === "Ontem" ? day.toLowerCase() : day} ${timeLabel(d)}`;
}

export function groupByDay<T extends { at: Date }>(rows: T[]) {
  const groups: { label: string; rows: T[] }[] = [];
  for (const r of rows) {
    const label = dayLabel(r.at);
    if (groups.at(-1)?.label !== label) groups.push({ label, rows: [] });
    groups.at(-1)!.rows.push(r);
  }
  return groups;
}
