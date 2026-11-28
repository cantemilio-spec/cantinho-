import { useState } from "react";
import type { FormEvent } from "react";
import { LIMITS, normalizePhone, validateCustomer } from "../lib/pricing";
import type { CustomerInput, Fulfillment } from "../lib/pricing";
import { cartSubtotal, toLineInputs } from "../lib/cart";
import type { CartLine, CartView } from "../lib/cart";
import { ApiError } from "../lib/api";
import type { CardapioApi } from "../lib/api";
import { formatBRL } from "../lib/format";
import { buildWhatsAppMessage, buildWhatsAppUrl, preopenWindow } from "../lib/whatsapp";
import type { MenuData, OrderSnapshot } from "../types";

const CUSTOMER_KEY = "cdc-customer-v1";

type Saved = { name: string; phone: string; street: string; number: string; neighborhood: string; complement: string; zoneId: string };

function loadSaved(): Partial<Saved> {
  try {
    return JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? "{}") as Partial<Saved>;
  } catch {
    return {};
  }
}
function save(v: Saved) {
  try {
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify(v));
  } catch {
    /* ignora */
  }
}

export function Checkout({
  menu,
  lines,
  view,
  api,
  onBack,
  onSaved,
}: {
  menu: MenuData;
  lines: CartLine[];
  view: CartView[];
  api: CardapioApi;
  onBack: () => void;
  /** `opened` = o WhatsApp já foi aberto automaticamente (se o navegador bloqueou, é false). */
  onSaved: (order: OrderSnapshot, opened: boolean) => void;
}) {
  const hasZones = menu.zones.some((z) => z.active);
  const init = loadSaved();

  const [name, setName] = useState(init.name ?? "");
  const [phone, setPhone] = useState(init.phone ?? "");
  const [fulfillment, setFulfillment] = useState<Fulfillment>("entrega");
  const [street, setStreet] = useState(init.street ?? "");
  const [number, setNumber] = useState(init.number ?? "");
  const [neighborhood, setNeighborhood] = useState(init.neighborhood ?? "");
  const [zoneId, setZoneId] = useState(init.zoneId && menu.zones.some((z) => z.id === init.zoneId) ? init.zoneId : "");
  const [complement, setComplement] = useState(init.complement ?? "");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const subtotal = cartSubtotal(view);
  const zone = menu.zones.find((z) => z.id === zoneId);
  // A taxa exibida aqui é só prévia: o servidor recalcula a partir do cadastro do restaurante.
  const fee: number | null = fulfillment === "retirada" ? 0 : hasZones ? (zone ? zone.feeCents : null) : null;
  const total = subtotal + (fee ?? 0);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const customer: CustomerInput = {
      name, phone, fulfillment, street, number,
      neighborhood: hasZones && zone ? zone.neighborhood : neighborhood,
      complement, notes,
    };
    const errs = validateCustomer(customer);
    if (fulfillment === "entrega" && hasZones && !zone) errs.push("Escolha o bairro de entrega.");
    if (errs.length > 0) {
      setErrors(errs);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setErrors([]);
    setBusy(true);
    // Precisa acontecer dentro do toque do cliente, antes da espera pelo servidor.
    const win = preopenWindow();
    try {
      const order = await api.createOrder({
        customer: { ...customer, zoneId: fulfillment === "entrega" && zone ? zone.id : null },
        lines: toLineInputs(lines),
        website,
      });
      save({ name, phone, street, number, neighborhood, complement, zoneId });
      let opened = false;
      if (win && !win.closed) {
        win.location.href = buildWhatsAppUrl(order.whatsappNumber, buildWhatsAppMessage(order));
        void api.markWhatsappOpened(order.id);
        opened = true;
      }
      onSaved(order, opened);
    } catch (err) {
      win?.close();
      setErrors([err instanceof ApiError ? err.message : "Não foi possível registrar o pedido. Tente novamente."]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  }

  const phoneOk = normalizePhone(phone) !== null;

  return (
    <form className="cdc-checkout" onSubmit={submit} noValidate>
      <button type="button" className="cdc-link-btn" onClick={onBack}>← Voltar ao cardápio</button>
      <h1>Finalizar pedido</h1>

      {errors.length > 0 && (
        <div className="cdc-error" role="alert">
          {errors.map((er) => <p key={er}>{er}</p>)}
        </div>
      )}

      <section className="cdc-card">
        <h2>Seus dados</h2>
        <label className="cdc-field"><span className="cdc-label">Nome</span>
          <input autoComplete="name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="cdc-field"><span className="cdc-label">Telefone</span>
          <input type="tel" inputMode="tel" autoComplete="tel" placeholder="(91) 99999-9999" value={phone}
            onChange={(e) => setPhone(e.target.value)} aria-invalid={phone !== "" && !phoneOk} required />
        </label>
      </section>

      <section className="cdc-card">
        <h2>Entrega ou retirada?</h2>
        <div className="cdc-seg" role="radiogroup" aria-label="Modalidade">
          {(["entrega", "retirada"] as Fulfillment[]).map((f) => (
            <label key={f} className={fulfillment === f ? "on" : ""}>
              <input type="radio" name="fulfillment" checked={fulfillment === f} onChange={() => setFulfillment(f)} />
              {f === "entrega" ? "Entrega" : "Retirar no local"}
            </label>
          ))}
        </div>

        {fulfillment === "entrega" && (
          <>
            <div className="cdc-row">
              <label className="cdc-field cdc-grow"><span className="cdc-label">Endereço</span>
                <input autoComplete="address-line1" value={street} maxLength={120} onChange={(e) => setStreet(e.target.value)} />
              </label>
              <label className="cdc-field cdc-narrow"><span className="cdc-label">Número</span>
                <input inputMode="numeric" value={number} maxLength={20} onChange={(e) => setNumber(e.target.value)} />
              </label>
            </div>
            {hasZones ? (
              <label className="cdc-field"><span className="cdc-label">Bairro</span>
                <select value={zoneId} onChange={(e) => setZoneId(e.target.value)}>
                  <option value="">Selecione o bairro</option>
                  {menu.zones.filter((z) => z.active).map((z) => (
                    <option key={z.id} value={z.id}>{z.neighborhood} — entrega {formatBRL(z.feeCents)}</option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="cdc-field"><span className="cdc-label">Bairro</span>
                <input value={neighborhood} maxLength={120} onChange={(e) => setNeighborhood(e.target.value)} />
              </label>
            )}
            <label className="cdc-field"><span className="cdc-label">Complemento ou ponto de referência <em>opcional</em></span>
              <input value={complement} maxLength={120} onChange={(e) => setComplement(e.target.value)} />
            </label>
            {!hasZones && <p className="cdc-hint">A taxa de entrega será informada pelo restaurante no WhatsApp.</p>}
          </>
        )}
      </section>

      <section className="cdc-card">
        <h2>Observações adicionais</h2>
        <textarea rows={2} maxLength={LIMITS.maxGeneralNotes} placeholder="Algo que o restaurante precise saber?"
          value={notes} onChange={(e) => setNotes(e.target.value)} />
        <p className="cdc-hint">O pagamento é combinado direto com o restaurante, pelo WhatsApp.</p>
      </section>

      <div className="cdc-hp" aria-hidden="true">
        <label>Não preencha <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
      </div>

      <section className="cdc-card cdc-summary">
        <h2>Resumo</h2>
        <ul>
          {view.filter((v) => v.priced).map(({ line, priced }) => (
            <li key={line.uid}>
              <span>{line.quantity}x {priced!.productName}{priced!.addons.length > 0 && <small> + {priced!.addons.map((a) => a.name).join(", ")}</small>}</span>
              <b>{formatBRL(priced!.lineTotalCents)}</b>
            </li>
          ))}
        </ul>
        <dl className="cdc-totals">
          <div><dt>Subtotal</dt><dd>{formatBRL(subtotal)}</dd></div>
          {fulfillment === "entrega" && (
            <div><dt>Entrega</dt><dd>{fee === null ? "a combinar" : formatBRL(fee)}</dd></div>
          )}
          <div className="cdc-total"><dt>Total</dt><dd>{formatBRL(total)}</dd></div>
        </dl>
        <p className="cdc-hint">Os valores finais são conferidos pelo sistema ao salvar o pedido.</p>
      </section>

      <button type="submit" className="cdc-btn cdc-btn-wa cdc-block" disabled={busy}>
        {busy ? "Salvando pedido…" : "Finalizar pedido pelo WhatsApp"}
      </button>
      <p className="cdc-hint cdc-center-text">O WhatsApp abre com a mensagem pronta. É só tocar em enviar.</p>
    </form>
  );
}
