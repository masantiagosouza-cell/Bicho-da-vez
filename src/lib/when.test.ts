import { describe, expect, it } from "vitest";
import { dayLabel, groupByDay, timeLabel, whenLabel } from "./when";

describe("datas no horário de Brasília", () => {
  const now = new Date("2026-12-18T15:00:00Z"); // 12:00 em SP
  it("hora local", () => expect(timeLabel(new Date("2026-12-18T12:42:00Z"))).toBe("09:42"));
  it("hoje e ontem pelo dia de SP, não de UTC", () => {
    expect(dayLabel(new Date("2026-12-18T02:30:00Z"), now)).toBe("Ontem"); // 23:30 do dia 17 em SP
    expect(dayLabel(new Date("2026-12-18T03:30:00Z"), now)).toBe("Hoje");
    expect(whenLabel(new Date("2026-12-17T21:10:00Z"), now)).toBe("ontem 18:10");
  });
  it("agrupa por dia mantendo a ordem", () => {
    const rows = [new Date("2026-12-18T12:00:00Z"), new Date("2026-12-18T11:00:00Z"), new Date("2026-12-16T11:00:00Z")].map(
      (at) => ({ at }),
    );
    expect(groupByDay(rows).map((g) => g.rows.length)).toEqual([2, 1]);
  });
});
