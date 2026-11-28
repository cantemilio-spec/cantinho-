import { useMemo, useState } from "react";
import { LIMITS, addonsForProduct, optionGroupsForProduct } from "../lib/pricing";
import type { Catalog, LineInput } from "../lib/pricing";
import { formatBRL } from "../lib/format";
import type { MenuCategory, MenuProduct } from "../types";
import { ProductImage } from "./Art";
import { Sheet } from "./Sheet";
import { Stepper } from "./Stepper";

export function ProductModal({
  product,
  category,
  catalog,
  onAdd,
  onClose,
}: {
  product: MenuProduct;
  category: MenuCategory;
  catalog: Catalog;
  onAdd: (line: LineInput) => void;
  onClose: () => void;
}) {
  // Somente adicionais cadastrados para a categoria deste produto.
  const addons = useMemo(() => addonsForProduct(catalog, product.id), [catalog, product.id]);
  const groups = useMemo(() => optionGroupsForProduct(catalog, product.id), [catalog, product.id]);

  const [quantity, setQuantity] = useState(1);
  const [addonQty, setAddonQty] = useState<Record<string, number>>({});
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");

  const addonsPerUnit = addons.reduce((s, a) => s + a.priceCents * (addonQty[a.id] ?? 0), 0);
  const unit = product.priceCents + addonsPerUnit;
  const total = unit * quantity;
  const missing = groups.filter((g) => !choice[g.group]);

  function submit() {
    if (missing.length > 0) return;
    onAdd({
      productId: product.id,
      quantity,
      addons: addons.filter((a) => (addonQty[a.id] ?? 0) > 0).map((a) => ({ addonId: a.id, quantity: addonQty[a.id] })),
      optionIds: groups.map((g) => choice[g.group]),
      notes: notes.trim(),
    });
  }

  return (
    <Sheet
      title={product.name}
      onClose={onClose}
      footer={
        <div className="cdc-foot-row">
          <Stepper value={quantity} min={1} max={LIMITS.maxQuantity} onChange={setQuantity} label="quantidade" />
          <button type="button" className="cdc-btn cdc-btn-gold cdc-grow" disabled={missing.length > 0} onClick={submit}>
            {missing.length > 0 ? `Escolha: ${missing[0].group}` : `Adicionar · ${formatBRL(total)}`}
          </button>
        </div>
      }
    >
      <div className="cdc-modal-photo">
        <ProductImage src={product.imageUrl} name={product.name} />
      </div>
      <p className="cdc-modal-cat">{category.name}</p>
      {product.description && <p className="cdc-modal-desc">{product.description}</p>}
      <p className="cdc-modal-price">
        {formatBRL(product.priceCents)}
        {addonsPerUnit > 0 && <small> + adicionais {formatBRL(addonsPerUnit)} = {formatBRL(unit)} cada</small>}
      </p>

      {groups.map((g) => (
        <fieldset className="cdc-field" key={g.group}>
          <legend>
            {g.group} <em>obrigatório</em>
          </legend>
          {g.options.map((o) => (
            <label className="cdc-choice" key={o.id}>
              <input
                type="radio"
                name={`opt-${g.group}`}
                checked={choice[g.group] === o.id}
                onChange={() => setChoice({ ...choice, [g.group]: o.id })}
              />
              <span>{o.name}</span>
            </label>
          ))}
        </fieldset>
      ))}

      {addons.length > 0 && (
        <fieldset className="cdc-field">
          <legend>Adicionais</legend>
          {addons.map((a) => (
            <div className="cdc-addon" key={a.id}>
              <div>
                <strong>{a.name}</strong>
                <span>+ {formatBRL(a.priceCents)}</span>
              </div>
              <Stepper
                value={addonQty[a.id] ?? 0}
                max={LIMITS.maxAddonQuantity}
                onChange={(v) => setAddonQty({ ...addonQty, [a.id]: v })}
                label={a.name}
              />
            </div>
          ))}
        </fieldset>
      )}

      <label className="cdc-field">
        <span className="cdc-label">Observações</span>
        <textarea
          rows={2}
          maxLength={LIMITS.maxNotes}
          placeholder="Ex.: sem cebola"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
    </Sheet>
  );
}
