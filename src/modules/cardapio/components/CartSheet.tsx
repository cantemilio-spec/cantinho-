import { LIMITS } from "../lib/pricing";
import type { CartAction, CartView } from "../lib/cart";
import { cartSubtotal } from "../lib/cart";
import { formatBRL } from "../lib/format";
import { Sheet } from "./Sheet";
import { Stepper } from "./Stepper";

export function CartSheet({
  view,
  dispatch,
  onCheckout,
  onClose,
}: {
  view: CartView[];
  dispatch: (a: CartAction) => void;
  onCheckout: () => void;
  onClose: () => void;
}) {
  const subtotal = cartSubtotal(view);
  const hasUnavailable = view.some((v) => v.priced === null);
  const empty = view.length === 0;

  return (
    <Sheet
      title="Seu carrinho"
      onClose={onClose}
      footer={
        empty ? (
          <button type="button" className="cdc-btn cdc-btn-ghost cdc-block" onClick={onClose}>
            Ver o cardápio
          </button>
        ) : (
          <div className="cdc-foot-col">
            <dl className="cdc-totals">
              <div><dt>Subtotal</dt><dd>{formatBRL(subtotal)}</dd></div>
              <div><dt>Entrega</dt><dd>calculada ao finalizar</dd></div>
              <div className="cdc-total"><dt>Total parcial</dt><dd>{formatBRL(subtotal)}</dd></div>
            </dl>
            {hasUnavailable && <p className="cdc-warn">Remova os itens indisponíveis para continuar.</p>}
            <button
              type="button"
              className="cdc-btn cdc-btn-gold cdc-block"
              disabled={hasUnavailable}
              onClick={onCheckout}
            >
              Finalizar pedido
            </button>
          </div>
        )
      }
    >
      {empty ? (
        <p className="cdc-empty">Seu carrinho está vazio. Escolha algo gostoso no cardápio.</p>
      ) : (
        <ul className="cdc-cart-list">
          {view.map(({ line, priced }) => (
            <li key={line.uid} className={priced ? "" : "cdc-unavailable"}>
              <div className="cdc-cart-top">
                <div>
                  <strong>{priced ? `${priced.categoryName} — ${priced.productName}` : "Item indisponível"}</strong>
                  {priced && priced.options.map((o) => (
                    <div className="cdc-cart-sub" key={o.group}>{o.group}: {o.name}</div>
                  ))}
                  {priced && priced.addons.length > 0 && (
                    <div className="cdc-cart-sub">
                      Adicionais: {priced.addons.map((a) => `${a.quantity > 1 ? a.quantity + "x " : ""}${a.name} (+${formatBRL(a.unitPriceCents * a.quantity)})`).join(", ")}
                    </div>
                  )}
                </div>
                <strong className="cdc-cart-price">{priced ? formatBRL(priced.lineTotalCents) : "—"}</strong>
              </div>
              {priced && (
                <label className="cdc-cart-notes">
                  <span>Observações</span>
                  <input
                    type="text"
                    maxLength={LIMITS.maxNotes}
                    placeholder="Ex.: sem cebola"
                    value={line.notes ?? ""}
                    onChange={(e) => dispatch({ type: "setNotes", uid: line.uid, notes: e.target.value })}
                  />
                </label>
              )}
              <div className="cdc-cart-actions">
                {priced && (
                  <Stepper
                    value={line.quantity}
                    min={1}
                    max={LIMITS.maxQuantity}
                    onChange={(v) => dispatch({ type: "setQty", uid: line.uid, quantity: v })}
                    label="quantidade"
                  />
                )}
                <button type="button" className="cdc-link-btn" onClick={() => dispatch({ type: "remove", uid: line.uid })}>
                  Remover
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
