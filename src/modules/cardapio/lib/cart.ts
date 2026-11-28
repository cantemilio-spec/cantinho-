import { LIMITS, priceLine } from "./pricing";
import type { Catalog, LineInput, PricedLine } from "./pricing";

/**
 * O carrinho guarda SOMENTE ids, quantidades e observações — nunca preços.
 * Os preços são recalculados a partir do cardápio atual a cada exibição.
 */
export type CartLine = LineInput & { uid: string };

export type CartAction =
  | { type: "add"; line: LineInput }
  | { type: "setQty"; uid: string; quantity: number }
  | { type: "setNotes"; uid: string; notes: string }
  | { type: "remove"; uid: string }
  | { type: "clear" }
  | { type: "load"; lines: CartLine[] };

let counter = 0;
function newUid(): string {
  counter += 1;
  return `${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Duas linhas com a mesma chave são o mesmo item (somam quantidade ao adicionar). */
export function lineKey(l: LineInput): string {
  const addons = [...l.addons].sort((a, b) => a.addonId.localeCompare(b.addonId));
  const options = [...l.optionIds].sort();
  return JSON.stringify([l.productId, addons.map((a) => [a.addonId, a.quantity]), options, (l.notes ?? "").trim()]);
}

export function cartReducer(state: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "add": {
      const key = lineKey(action.line);
      const found = state.find((l) => lineKey(l) === key);
      if (found) {
        return state.map((l) =>
          l.uid === found.uid ? { ...l, quantity: Math.min(LIMITS.maxQuantity, l.quantity + action.line.quantity) } : l,
        );
      }
      return [...state, { ...action.line, notes: (action.line.notes ?? "").trim(), uid: newUid() }];
    }
    case "setQty": {
      if (action.quantity <= 0) return state.filter((l) => l.uid !== action.uid);
      const q = Math.min(LIMITS.maxQuantity, Math.floor(action.quantity));
      return state.map((l) => (l.uid === action.uid ? { ...l, quantity: q } : l));
    }
    case "setNotes":
      return state.map((l) => (l.uid === action.uid ? { ...l, notes: action.notes.slice(0, LIMITS.maxNotes) } : l));
    case "remove":
      return state.filter((l) => l.uid !== action.uid);
    case "clear":
      return [];
    case "load":
      return action.lines;
  }
}

export type CartView = { line: CartLine; priced: PricedLine | null };

/** Recalcula cada linha pelo cardápio atual. `priced = null` => item que não está mais disponível. */
export function viewCart(lines: CartLine[], catalog: Catalog): CartView[] {
  return lines.map((line) => {
    try {
      return { line, priced: priceLine(catalog, line) };
    } catch {
      return { line, priced: null };
    }
  });
}

export function cartSubtotal(view: CartView[]): number {
  return view.reduce((s, v) => s + (v.priced ? v.priced.lineTotalCents : 0), 0);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((s, l) => s + l.quantity, 0);
}

/** Remove as chaves auxiliares: é o que se envia ao servidor. */
export function toLineInputs(lines: CartLine[]): LineInput[] {
  return lines.map((l) => ({
    productId: l.productId,
    quantity: l.quantity,
    addons: l.addons,
    optionIds: l.optionIds,
    notes: l.notes,
  }));
}

const STORAGE_KEY = "cdc-cart-v1";

export function loadStoredCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((l) => l && typeof l.productId === "string" && Number.isInteger(l.quantity))
      .map((l) => ({
        productId: l.productId,
        quantity: l.quantity,
        addons: l.addons ?? [],
        optionIds: l.optionIds ?? [],
        notes: l.notes ?? "",
        uid: newUid(),
      }));
  } catch {
    return [];
  }
}

export function storeCart(lines: CartLine[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    /* modo privado / armazenamento bloqueado: o carrinho vive só na memória */
  }
}
