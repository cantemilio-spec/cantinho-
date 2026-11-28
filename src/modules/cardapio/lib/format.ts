/** 1600 -> "R$ 16,00" (espaço comum, seguro para WhatsApp). */
export function formatBRL(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.round(cents));
  const reais = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const centavos = (abs % 100).toString().padStart(2, "0");
  return `${sign}R$ ${reais},${centavos}`;
}

/** "12,50" | "12.5" | "12" -> 1250 ; null se inválido. */
export function parseBRLToCents(text: string): number | null {
  const t = text.trim().replace(/^R\$\s*/i, "").replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(parseFloat(t) * 100);
}
