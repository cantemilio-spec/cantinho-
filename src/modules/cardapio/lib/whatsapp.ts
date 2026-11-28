import type { OrderSnapshot } from "../types";

// Sem imports de runtime de propósito (roda direto no Node nos testes).
function brl(cents: number): string {
  const abs = Math.abs(Math.round(cents));
  const reais = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${cents < 0 ? "-" : ""}R$ ${reais},${(abs % 100).toString().padStart(2, "0")}`;
}

/** 1 -> "#001" */
export function orderLabel(n: number): string {
  return `#${String(n).padStart(3, "0")}`;
}

/**
 * Monta a mensagem a partir do pedido JÁ SALVO e calculado pelo servidor
 * (nunca a partir de valores digitados no navegador).
 *
 * Nomes se repetem entre categorias ("Com ovo"), então aparecem como "Pães — Com ovo".
 */
export function buildWhatsAppMessage(o: OrderSnapshot): string {
  const c = o.customer;
  const out: string[] = [];
  out.push("NOVO PEDIDO - CANTINHO DO CAFÉ", "", `Pedido: ${orderLabel(o.number)}`, "", `Cliente: ${c.name}`, "");

  out.push("ITENS:");
  for (const l of o.lines) {
    const label = `${l.categoryName} — ${l.productName}`;
    out.push(
      l.quantity > 1
        ? `${l.quantity}x ${label} - ${brl(l.unitPriceCents)} cada`
        : `${l.quantity}x ${label} - ${brl(l.unitPriceCents)}`,
    );
    for (const opt of l.options) out.push(`   ${opt.group}: ${opt.name}`);
    for (const a of l.addons) {
      const each = a.unitPriceCents * a.quantity;
      const qty = a.quantity > 1 ? `${a.quantity}x ` : "";
      out.push(`   + ${qty}${a.name} (+${brl(each)}${l.quantity > 1 ? " cada" : ""})`);
    }
    if (l.notes) out.push(`   Obs: ${l.notes}`);
  }
  out.push("");

  out.push(`Subtotal: ${brl(o.subtotalCents)}`);
  if (c.fulfillment === "entrega") {
    out.push(`Entrega: ${o.deliveryFeeCents === null ? "a combinar" : brl(o.deliveryFeeCents)}`);
  }
  out.push(`TOTAL: ${brl(o.totalCents)}`);
  if (c.fulfillment === "entrega" && o.deliveryFeeCents === null) {
    out.push("(a taxa de entrega será informada pelo restaurante)");
  }
  out.push("");

  if (c.fulfillment === "entrega") {
    out.push("ENTREGA:", [c.street, c.number].filter(Boolean).join(", "), `Bairro: ${c.neighborhood}`);
    if (c.complement) out.push(`Complemento/Referência: ${c.complement}`);
  } else {
    out.push("RETIRADA NO ESTABELECIMENTO");
  }

  if (c.notes) out.push("", `Observações: ${c.notes}`);
  return out.join("\n");
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Abre uma aba em branco DENTRO do toque do cliente (antes de salvar o pedido), para o navegador
 * não bloquear o WhatsApp depois da espera. Devolve null se o navegador não permitir.
 */
export function preopenWindow(): Window | null {
  try {
    return window.open("", "_blank");
  } catch {
    return null;
  }
}
