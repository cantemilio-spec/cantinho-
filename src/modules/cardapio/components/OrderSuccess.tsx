import { useState } from "react";
import type { CardapioApi } from "../lib/api";
import { formatBRL } from "../lib/format";
import { buildWhatsAppMessage, buildWhatsAppUrl, orderLabel } from "../lib/whatsapp";
import type { OrderSnapshot } from "../types";

/**
 * Tela exibida depois que o pedido foi SALVO. O pedido só chega ao restaurante quando o cliente
 * toca em "enviar" dentro do WhatsApp — por isso o texto nunca diz que foi enviado.
 */
export function OrderSuccess({
  order,
  opened,
  api,
  onNewOrder,
}: {
  order: OrderSnapshot;
  opened: boolean;
  api: CardapioApi;
  onNewOrder: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const message = buildWhatsAppMessage(order);
  const url = buildWhatsAppUrl(order.whatsappNumber, message);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="cdc-success">
      <div className="cdc-badge" aria-hidden="true">{orderLabel(order.number)}</div>
      <h1>Pedido {orderLabel(order.number)} anotado</h1>
      <p className="cdc-lead">
        {opened ? (
          <>O WhatsApp foi aberto com a sua mensagem. <strong>Falta só tocar em enviar lá:</strong> o restaurante ainda <u>não recebeu</u> o pedido.</>
        ) : (
          <><strong>Falta só um passo:</strong> o restaurante ainda <u>não recebeu</u> o pedido. Toque no botão abaixo, o WhatsApp abre com a mensagem pronta e então toque em <b>enviar</b>.</>
        )}
      </p>

      <a className="cdc-btn cdc-btn-wa cdc-block" href={url} target="_blank" rel="noopener noreferrer"
        onClick={() => { void api.markWhatsappOpened(order.id); }}>
        {opened ? "Abrir o WhatsApp de novo" : "Abrir WhatsApp e enviar o pedido"}
      </a>

      <p className="cdc-hint">
        Total: <b>{formatBRL(order.totalCents)}</b>
        {order.deliveryFeeCents === null && order.customer.fulfillment === "entrega" && " (mais a taxa de entrega, que o restaurante vai informar)"}
        . O pagamento é combinado com o restaurante pelo WhatsApp.
      </p>

      <details className="cdc-card">
        <summary>Ver a mensagem</summary>
        <pre className="cdc-pre">{message}</pre>
        <button type="button" className="cdc-btn cdc-btn-ghost" onClick={copy}>
          {copied ? "Copiado!" : "Copiar mensagem"}
        </button>
      </details>

      <button type="button" className="cdc-link-btn" onClick={onNewOrder}>Fazer um novo pedido</button>
    </div>
  );
}
