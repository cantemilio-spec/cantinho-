import { test } from "node:test";
import assert from "node:assert/strict";
import { cartReducer, viewCart, cartSubtotal, cartCount, toLineInputs, lineKey } from "../src/modules/cardapio/lib/cart.ts";
import type { CartLine } from "../src/modules/cardapio/lib/cart.ts";
import type { Catalog, LineInput } from "../src/modules/cardapio/lib/pricing.ts";

const catalog: Catalog = {
  categories: { c1: { id: "c1", name: "Pães", active: true } },
  products: {
    p1: { id: "p1", categoryId: "c1", name: "Misto", priceCents: 900, active: true },
    p2: { id: "p2", categoryId: "c1", name: "Com ovo", priceCents: 600, active: true },
  },
  addons: { a1: { id: "a1", categoryId: "c1", name: "Queijo", priceCents: 400, active: true } },
  options: {},
  zones: {},
};
const line = (over: Partial<LineInput> = {}): LineInput => ({ productId: "p1", quantity: 1, addons: [], optionIds: [], notes: "", ...over });

test("carrinho: adicionar vários produtos e somar quantidade de itens iguais", () => {
  let s: CartLine[] = [];
  s = cartReducer(s, { type: "add", line: line() });
  s = cartReducer(s, { type: "add", line: line({ productId: "p2" }) });
  s = cartReducer(s, { type: "add", line: line() }); // igual ao primeiro
  assert.equal(s.length, 2);
  assert.equal(s[0].quantity, 2);
  assert.equal(cartCount(s), 3);
});

test("carrinho: mesmo produto com adicional ou observação diferente é linha separada", () => {
  let s: CartLine[] = [];
  s = cartReducer(s, { type: "add", line: line() });
  s = cartReducer(s, { type: "add", line: line({ addons: [{ addonId: "a1", quantity: 1 }] }) });
  s = cartReducer(s, { type: "add", line: line({ notes: "sem cebola" }) });
  assert.equal(s.length, 3);
  assert.notEqual(lineKey(s[0]), lineKey(s[1]));
});

test("carrinho: alterar quantidade, observação e remover", () => {
  let s = cartReducer([], { type: "add", line: line() });
  const uid = s[0].uid;
  s = cartReducer(s, { type: "setQty", uid, quantity: 4 });
  assert.equal(s[0].quantity, 4);
  s = cartReducer(s, { type: "setNotes", uid, notes: "bem passado" });
  assert.equal(s[0].notes, "bem passado");
  assert.equal(s[0].uid, uid); // uid estável: o campo de texto não perde o foco
  s = cartReducer(s, { type: "setQty", uid, quantity: 999 });
  assert.equal(s[0].quantity, 50); // limite
  s = cartReducer(s, { type: "setQty", uid, quantity: 0 });
  assert.equal(s.length, 0);
  s = cartReducer(cartReducer([], { type: "add", line: line() }), { type: "clear" });
  assert.equal(s.length, 0);
});

test("carrinho: subtotal usa o preço ATUAL do cardápio (carrinho não guarda preço)", () => {
  let s: CartLine[] = [];
  s = cartReducer(s, { type: "add", line: line({ quantity: 2, addons: [{ addonId: "a1", quantity: 1 }] }) });
  assert.equal(cartSubtotal(viewCart(s, catalog)), (900 + 400) * 2);
  catalog.products.p1.priceCents = 1000; // administrador mudou o preço
  assert.equal(cartSubtotal(viewCart(s, catalog)), (1000 + 400) * 2);
  catalog.products.p1.priceCents = 900;
  assert.ok(!("priceCents" in toLineInputs(s)[0]));
});

test("carrinho: produto desativado vira item indisponível e não entra no subtotal", () => {
  const s = cartReducer([], { type: "add", line: line() });
  catalog.products.p1.active = false;
  const v = viewCart(s, catalog);
  assert.equal(v[0].priced, null);
  assert.equal(cartSubtotal(v), 0);
  catalog.products.p1.active = true;
});
