import { describe, it, expect } from "vitest";
import { computeRanking, nameKey, shortName, winners, type RankInput } from "./game";

const p = (id: number, ...slots: ("comum" | "possivel" | "rara")[]): RankInput => ({
  participantId: id,
  sightings: slots.map((slot) => ({ slot })),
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
