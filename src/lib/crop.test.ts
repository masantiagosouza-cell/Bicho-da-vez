import { describe, expect, it } from "vitest";
import { cropRect, parseCrop } from "./crop";

describe("cropRect", () => {
  it("zoom 1 centralizado cobre a altura de uma foto larga", () => {
    const r = cropRect(1600, 1000, { x: 0.5, y: 0.5, zoom: 1 }, 1.25);
    expect(r).toEqual({ left: 175, top: 0, width: 1250, height: 1000 });
  });
  it("não deixa a janela sair da foto", () => {
    const r = cropRect(1600, 1000, { x: 1, y: 0, zoom: 2 }, 1.25);
    expect(r).toEqual({ left: 975, top: 0, width: 625, height: 500 });
  });
  it("limita valores inválidos do formulário", () => {
    expect(parseCrop("9", "-1", "abc")).toEqual({ x: 1, y: 0, zoom: 1 });
    expect(parseCrop(null, undefined, "5")).toEqual({ x: 0.5, y: 0.5, zoom: 3 });
  });
});
