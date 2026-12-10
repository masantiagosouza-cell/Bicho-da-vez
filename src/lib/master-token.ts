/**
 * Token da sessão do master: HMAC da senha. Trocar MASTER_PASSWORD na Vercel
 * desconecta todas as sessões. Usa Web Crypto (funciona no proxy e no Node).
 */
export const MASTER_COOKIE = "bicho_master";

export async function masterToken(): Promise<string | null> {
  const password = process.env.MASTER_PASSWORD;
  if (!password) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode("bicho-da-vez/master/v1"));
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function isValidMasterToken(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const expected = await masterToken();
  if (!expected || expected.length !== value.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ value.charCodeAt(i);
  return diff === 0;
}
