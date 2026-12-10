import { createAvatar } from "@dicebear/core";
import * as thumbs from "@dicebear/thumbs";
import { nameKey } from "./game";

/**
 * Avatares DiceBear "Thumbs" (arte CC0 1.0, código MIT: sem crédito exigido).
 * Cores tiradas da paleta do app.
 */
const BACKGROUNDS = ["c7e7ff", "d3e5f0", "ffe7b0", "ffdad3", "cdebd6", "f1e6d1"];
const SHAPES = ["00658f", "0b4a63", "1f7aa3", "b58100", "d9653b", "4f9a6b"];

export function avatarDataUri(seed: string): string {
  return createAvatar(thumbs, {
    seed,
    backgroundColor: BACKGROUNDS,
    shapeColor: SHAPES,
    radius: 50,
  }).toDataUri();
}

/** Semente padrão: o nome completo normalizado. "Trocar avatar" acrescenta #1, #2... */
export function avatarSeed(firstName: string, lastName: string, variant = 0): string {
  const base = nameKey(firstName, lastName);
  return variant ? `${base}#${variant}` : base;
}
