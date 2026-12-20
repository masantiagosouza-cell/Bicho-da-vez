import { describe, it, expect } from "vitest";
import { SLOT_CATEGORY, computeRanking, nameKey, shortName, winners, type RankInput } from "./game";
import type { Slot } from "@/db/schema";

const p = (id: number, ...slots: Slot[]): RankInput => ({
  participantId: id,
  sightings: slots.map((slot) => ({ category: SLOT_CATEGORY[slot] })),
});

describe("nameKey", () => {
  it("ignora maiúsculas, acentos e espaços extras", () => {
    expect(nameKey("Ana", "Pereira")).toBe(nameKey("  ána ", " PEREIRA "));
    expect(nameKey("João", "da  Silva")).toBe("joao da silva");
  });
  it("diferencia nomes diferentes", () => {
    expect(nameKey("Ana", "Pereira")).not.toBe(nameKey("Ana", "Pereiras"));
  });
});

describe("shortName", () => {
  it("usa a inicial do sobrenome", () => {
    expect(shortName("Ana", "pereira")).toBe("Ana P.");
  });
});

describe("computeRanking", () => {
  it("soma 1, 2 e 3 pontos por espaço", () => {
    const [row] = computeRanking([p(1, "comum", "possivel", "rara")]);
    expect(row.points).toBe(6);
    expect(row.rares).toBe(1);
  });

  it("as 6 cartas de um mergulho valem até 10 pontos", () => {
    const [row] = computeRanking([p(1, "comum", "comum2", "comum3", "possivel", "possivel2", "rara")]);
    expect(row.points).toBe(10);
    expect(row.rares).toBe(1);
  });

  it("desempata por número de raros", () => {
    // 1: 3+3 = 6 pts, 2 raros. 2: 2+2+1+1 = 6 pts, 0 raros.
    const r = computeRanking([p(2, "possivel", "possivel", "comum", "comum"), p(1, "rara", "rara")]);
    expect(r.map((x) => [x.participantId, x.position])).toEqual([
      [1, 1],
      [2, 2],
    ]);
  });

  it("empate persistente divide a posição e todos vencem", () => {
    const r = computeRanking([p(1, "rara", "comum"), p(2, "rara", "comum"), p(3, "possivel")]);
    expect(r.map((x) => x.position)).toEqual([1, 1, 3]);
    expect(winners(r).map((x) => x.participantId).sort()).toEqual([1, 2]);
  });

  it("sem pontos, ninguém vence", () => {
    expect(winners(computeRanking([p(1), p(2)]))).toEqual([]);
  });
});

import { joinNames, podiumSteps } from "./game";

describe("podiumSteps", () => {
  it("monta os 3 degraus", () => {
    const r = computeRanking([p(1, "rara", "rara"), p(2, "rara"), p(3, "possivel"), p(4, "comum")]);
    expect(podiumSteps(r).map((s) => [s.position, s.rows.map((x) => x.participantId)])).toEqual([
      [1, [1]],
      [2, [2]],
      [3, [3]],
    ]);
  });
  it("empatados dividem o degrau e o seguinte pula", () => {
    const r = computeRanking([p(1, "rara"), p(2, "rara"), p(3, "comum")]);
    expect(podiumSteps(r).map((s) => [s.position, s.rows.length])).toEqual([
      [1, 2],
      [3, 1],
    ]);
  });
  it("quem não pontuou não sobe ao pódio", () => {
    const r = computeRanking([p(1, "comum"), p(2), p(3)]);
    expect(podiumSteps(r).map((s) => s.position)).toEqual([1]);
  });
});

describe("joinNames", () => {
  it("junta nomes em português", () => {
    expect(joinNames(["Ana"])).toBe("Ana");
    expect(joinNames(["Ana", "Bia"])).toBe("Ana e Bia");
    expect(joinNames(["Ana", "Bia", "Caio"])).toBe("Ana, Bia e Caio");
  });
});
