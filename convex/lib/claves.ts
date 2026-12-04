export const MIN_CLAVE_TEMPORAL = 4;
export const MAX_INTENTOS_CLAVE_TEMPORAL = 10;

export async function hashClave(clave: string) {
  const datos = new TextEncoder().encode(`pilates-clave-temporal:${clave}`);
  const digest = await crypto.subtle.digest("SHA-256", datos);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
