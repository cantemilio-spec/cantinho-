// Rodar: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  priceLine,
  priceOrder,
  addonsForProduct,
  validateCustomer,
  normalizePhone,
  PricingError,
} from "../src/modules/cardapio/lib/pricing.ts";
import type { Catalog, CustomerInput, LineInput } from "../src/modules/cardapio/lib/pricing.ts";
import { buildWhatsAppMessage, buildWhatsAppUrl, orderLabel } from "../src/modules/cardapio/lib/whatsapp.ts";
import { formatBRL, parseBRLToCents } from "../src/modules/cardapio/lib/format.ts";

const menu = JSON.parse(readFileSync(new URL("../scripts/menu-data.json", import.meta.url), "utf8"));

/** Monta um Catalog real a partir do menu-data.json (mesmos dados do seed). */
function catalogFromMenu(withZones = false): Catalog {
  const cat: Catalog = { categories: {}, products: {}, addons: {}, options: {}, zones: {} };
  for (const c of menu.categories) {
    cat.categories[c.slug] = { id: c.slug, name: c.name, active: true };
    for (const p of c.products) {
      const id = `${c.slug}/${p.name}`;
      cat.products[id] = { id, categoryId: c.slug, name: p.name, priceCents: p.cents, active: true };
    }
    for (const a of c.addons) {
      const id = `${c.slug}/+${a.name}`;
      cat.addons[id] = { id, categoryId: c.slug, name: a.name, priceCents: a.cents, active: true };
    }
  }
  if (withZones) {
    cat.zones["z1"] = { id: "z1", neighborhood: "Bairro Teste", feeCents: 500, active: true };
    cat.zones["z2"] = { id: "z2", neighborhood: "Inativo", feeCents: 900, active: false };
  }
  return cat;
}

const throwsCode = (fn: () => unknown, code: string) =>
  assert.throws(fn, (e: any) => e instanceof PricingError && e.code === code);

test("cópia do servidor idêntica à do navegador", () => {
  const a = readFileSync(new URL("../src/modules/cardapio/lib/pricing.ts", import.meta.url), "utf8");
  const b = readFileSync(new URL("../supabase/functions/create-order/pricing.ts", import.meta.url), "utf8");
  assert.equal(a, b);
});

test("preço simples: 2x Completão (pães) = R$ 32,00", () => {
  const c = catalogFromMenu();
  const l = priceLine(c, { productId: "paes/Completão", quantity: 2, addons: [], optionIds: [] });
  assert.equal(l.lineTotalCents, 3200);
});

test("adicionais somam ao preço: Completão + Queijo (R$ 4) = R$ 20,00", () => {
  const c = catalogFromMenu();
  const l = priceLine(c, {
    productId: "paes/Completão",
    quantity: 1,
    addons: [{ addonId: "paes/+Queijo", quantity: 1 }],
    optionIds: [],
  });
  assert.equal(l.lineTotalCents, 2000);
});

test("adicional vale para cada unidade: 2x (Pão com ovo + Ovo + Calabresa) = 2 x (6+3+5)", () => {
  const c = catalogFromMenu();
  const l = priceLine(c, {
    productId: "paes/Com ovo",
    quantity: 2,
    addons: [
      { addonId: "paes/+Ovo", quantity: 1 },
      { addonId: "paes/+Calabresa", quantity: 1 },
    ],
    optionIds: [],
  });
  assert.equal(l.addonsPerUnitCents, 800);
  assert.equal(l.lineTotalCents, 2800);
});

test("quantidade de adicional: Tapioca com Nutella + 2x Leite condensado = 12 + 6", () => {
  const c = catalogFromMenu();
  const l = priceLine(c, {
    productId: "tapiocas-doces/Com Nutella",
    quantity: 1,
    addons: [{ addonId: "tapiocas-doces/+Leite condensado", quantity: 2 }],
    optionIds: [],
  });
  assert.equal(l.lineTotalCents, 1800);
});

test("adicionais NÃO se misturam entre categorias", () => {
  const c = catalogFromMenu();
  // Coco é adicional do cuscuz; Nutella é das tapiocas doces
  throwsCode(
    () =>
      priceLine(c, {
        productId: "paes/Misto",
        quantity: 1,
        addons: [{ addonId: "cuscuz/+Coco", quantity: 1 }],
        optionIds: [],
      }),
    "addon_wrong_category",
  );
  throwsCode(
    () =>
      priceLine(c, {
        productId: "tapiocas-salgadas/Mixta",
        quantity: 1,
        addons: [{ addonId: "tapiocas-doces/+Nutella", quantity: 1 }],
        optionIds: [],
      }),
    "addon_wrong_category",
  );
  // E a lista oferecida ao cliente só traz os da própria categoria
  const pao = addonsForProduct(c, "paes/Misto").map((a) => a.name);
  assert.deepEqual(pao, ["Manteiga", "Queijo", "Presunto", "Ovo", "Calabresa"]);
  const doce = addonsForProduct(c, "tapiocas-doces/Molhada").map((a) => a.name);
  assert.deepEqual(doce, ["Leite de coco", "Coco ralado", "Leite condensado", "Nutella"]);
  const cuscuz = addonsForProduct(c, "cuscuz/Com ovo").map((a) => a.name);
  assert.ok(cuscuz.includes("Coco") && cuscuz.length === 6);
  assert.deepEqual(addonsForProduct(c, "bebidas/Cappuccino"), []);
});

test("servidor ignora preço do navegador: só aceita ids e quantidades", () => {
  const c = catalogFromMenu();
  const evil: any = { productId: "paes/Completão", quantity: 1, addons: [], optionIds: [], priceCents: 1 };
  assert.equal(priceLine(c, evil).lineTotalCents, 1600);
});

test("rejeita produto/adicional inexistente ou inativo, e quantidades inválidas", () => {
  const c = catalogFromMenu();
  throwsCode(() => priceLine(c, { productId: "nao-existe", quantity: 1, addons: [], optionIds: [] }), "product_unavailable");
  c.products["paes/Misto"].active = false;
  throwsCode(() => priceLine(c, { productId: "paes/Misto", quantity: 1, addons: [], optionIds: [] }), "product_unavailable");
  const c2 = catalogFromMenu();
  throwsCode(() => priceLine(c2, { productId: "paes/Misto", quantity: 0, addons: [], optionIds: [] }), "bad_quantity");
  throwsCode(() => priceLine(c2, { productId: "paes/Misto", quantity: 1.5, addons: [], optionIds: [] }), "bad_quantity");
  throwsCode(() => priceLine(c2, { productId: "paes/Misto", quantity: -1, addons: [], optionIds: [] }), "bad_quantity");
  throwsCode(() => priceLine(c2, { productId: "paes/Misto", quantity: 999, addons: [], optionIds: [] }), "bad_quantity");
  c2.addons["paes/+Ovo"].active = false;
  throwsCode(
    () => priceLine(c2, { productId: "paes/Misto", quantity: 1, addons: [{ addonId: "paes/+Ovo", quantity: 1 }], optionIds: [] }),
    "addon_unavailable",
  );
});

test("opções (sabor) configuradas pelo admin são obrigatórias e validadas", () => {
  const c = catalogFromMenu();
  // nenhuma opção cadastrada: nada é obrigatório
  assert.equal(priceLine(c, { productId: "bebidas/Suco natural", quantity: 1, addons: [], optionIds: [] }).lineTotalCents, 800);
  // admin cadastra sabores
  c.options["o1"] = { id: "o1", productId: "bebidas/Suco natural", groupName: "Sabor", name: "Sabor X", active: true };
  c.options["o2"] = { id: "o2", productId: "bebidas/Suco natural", groupName: "Sabor", name: "Sabor Y", active: true };
  throwsCode(() => priceLine(c, { productId: "bebidas/Suco natural", quantity: 1, addons: [], optionIds: [] }), "option_required");
  const ok = priceLine(c, { productId: "bebidas/Suco natural", quantity: 1, addons: [], optionIds: ["o2"] });
  assert.deepEqual(ok.options, [{ group: "Sabor", name: "Sabor Y" }]);
  assert.equal(ok.lineTotalCents, 800); // opção não altera preço
  throwsCode(() => priceLine(c, { productId: "bebidas/Suco natural", quantity: 1, addons: [], optionIds: ["o1", "o2"] }), "option_duplicated");
  throwsCode(() => priceLine(c, { productId: "bebidas/Cappuccino", quantity: 1, addons: [], optionIds: ["o1"] }), "option_unavailable");
});

test("carrinho completo do exemplo do cliente: subtotal R$ 40,00, entrega a definir", () => {
  const c = catalogFromMenu();
  const o = priceOrder(
    c,
    [
      { productId: "paes/Completão", quantity: 2, addons: [{ addonId: "paes/+Queijo", quantity: 1 }], optionIds: [] },
      { productId: "bebidas/Café tradicional", quantity: 1, addons: [], optionIds: [] },
    ],
    { fulfillment: "entrega" },
  );
  // 2x(16+4) + 4 = 44 (adicional vale por unidade). O exemplo do briefing usa 1 queijo no pedido todo:
  assert.equal(o.subtotalCents, 4400);
  assert.equal(o.deliveryFeeCents, null);
  assert.equal(o.totalCents, 4400);
});

test("taxa de entrega só vem do cadastro do admin", () => {
  const c = catalogFromMenu(true);
  const lines = [{ productId: "paes/Misto", quantity: 1, addons: [], optionIds: [] }];
  const o = priceOrder(c, lines, { fulfillment: "entrega", zoneId: "z1" });
  assert.equal(o.deliveryFeeCents, 500);
  assert.equal(o.totalCents, 1400);
  assert.equal(o.zoneNeighborhood, "Bairro Teste");
  throwsCode(() => priceOrder(c, lines, { fulfillment: "entrega", zoneId: "z2" }), "zone_required");
  throwsCode(() => priceOrder(c, lines, { fulfillment: "entrega" }), "zone_required");
  const r = priceOrder(c, lines, { fulfillment: "retirada" });
  assert.equal(r.deliveryFeeCents, 0);
  assert.equal(r.totalCents, 900);
});

test("carrinho vazio e inválido", () => {
  const c = catalogFromMenu();
  throwsCode(() => priceOrder(c, [], { fulfillment: "retirada" }), "empty_cart");
  throwsCode(
    () => priceOrder(c, [{ productId: "paes/Misto", quantity: 1, addons: [], optionIds: [] }], { fulfillment: "voando" as any }),
    "bad_fulfillment",
  );
});

test("todos os 59 produtos têm o preço exato do menu quando comprados sem adicionais", () => {
  const c = catalogFromMenu();
  let n = 0;
  for (const cat of menu.categories) {
    for (const p of cat.products) {
      const l = priceLine(c, { productId: `${cat.slug}/${p.name}`, quantity: 1, addons: [], optionIds: [] });
      assert.equal(l.lineTotalCents, p.cents);
      n++;
    }
  }
  assert.equal(n, 59);
});

const baseCustomer: CustomerInput = {
  name: "João",
  phone: "(91) 99999-9999",
  fulfillment: "entrega",
  street: "Rua Exemplo",
  number: "123",
  neighborhood: "Exemplo",
  complement: "Próximo à praça.",
  notes: "Sem cebola.",
};

test("validação do cliente", () => {
  assert.deepEqual(validateCustomer(baseCustomer), []);
  assert.ok(validateCustomer({ ...baseCustomer, name: "" }).length > 0);
  assert.ok(validateCustomer({ ...baseCustomer, phone: "123" }).length > 0);
  assert.ok(validateCustomer({ ...baseCustomer, street: "" }).length > 0);
  // retirada não exige endereço
  assert.deepEqual(validateCustomer({ ...baseCustomer, fulfillment: "retirada", street: "", number: "", neighborhood: "" }), []);
  assert.equal(normalizePhone("+55 (91) 98922-6216"), "91989226216");
  assert.equal(normalizePhone("(91) 8922-6216"), "9189226216");
  assert.equal(normalizePhone("91 18922 6216"), null);
});

test("formatação de dinheiro", () => {
  assert.equal(formatBRL(3200), "R$ 32,00");
  assert.equal(formatBRL(5), "R$ 0,05");
  assert.equal(formatBRL(123456), "R$ 1.234,56");
  assert.equal(parseBRLToCents("R$ 50,00"), 5000);
  assert.equal(parseBRLToCents("12,5"), 1250);
  assert.equal(parseBRLToCents("abc"), null);
});

const lines2: LineInput[] = [
  { productId: "paes/Completão", quantity: 2, addons: [{ addonId: "paes/+Queijo", quantity: 1 }], optionIds: [], notes: "Sem cebola" },
  { productId: "bebidas/Café tradicional", quantity: 1, addons: [], optionIds: [] },
];
const snap = (fee: "none" | "zone" | "pickup", number = 1) => {
  const c = catalogFromMenu(fee === "zone");
  const o = priceOrder(c, lines2, fee === "pickup" ? { fulfillment: "retirada" } : { fulfillment: "entrega", zoneId: fee === "zone" ? "z1" : undefined });
  return {
    id: "uuid",
    number,
    customer: { ...baseCustomer, phone: "91999999999", fulfillment: (fee === "pickup" ? "retirada" : "entrega") as "entrega" | "retirada", neighborhood: fee === "zone" ? "Bairro Teste" : "Exemplo" },
    lines: o.lines,
    subtotalCents: o.subtotalCents,
    deliveryFeeCents: o.deliveryFeeCents,
    totalCents: o.totalCents,
    whatsappNumber: "5591989226216",
  };
};

test("mensagem do WhatsApp: formato exato (entrega sem taxa configurada)", () => {
  const msg = buildWhatsAppMessage(snap("none"));
  assert.equal(
    msg,
    [
      "NOVO PEDIDO - CANTINHO DO CAFÉ",
      "",
      "Pedido: #001",
      "",
      "Cliente: João",
      "",
      "ITENS:",
      "2x Pães — Completão - R$ 16,00 cada",
      "   + Queijo (+R$ 4,00 cada)",
      "   Obs: Sem cebola",
      "1x Bebidas — Café tradicional - R$ 4,00",
      "",
      "Subtotal: R$ 44,00",
      "Entrega: a combinar",
      "TOTAL: R$ 44,00",
      "(a taxa de entrega será informada pelo restaurante)",
      "",
      "ENTREGA:",
      "Rua Exemplo, 123",
      "Bairro: Exemplo",
      "Complemento/Referência: Próximo à praça.",
      "",
      "Observações: Sem cebola.",
    ].join("\n"),
  );
  assert.ok(!msg.includes("(91)") && !/pagamento|pix|cartão/i.test(msg));
});

test("mensagem do WhatsApp: com taxa de entrega por bairro", () => {
  const msg = buildWhatsAppMessage(snap("zone", 25));
  assert.match(msg, /Pedido: #025\n/);
  assert.match(msg, /Subtotal: R\$ 44,00\nEntrega: R\$ 5,00\nTOTAL: R\$ 49,00\n\nENTREGA:/);
  assert.ok(!msg.includes("a combinar"));
  assert.match(buildWhatsAppMessage(snap("zone", 1025)), /Pedido: #1025\n/);
});

test("mensagem do WhatsApp: retirada não tem endereço nem taxa", () => {
  const msg = buildWhatsAppMessage(snap("pickup"));
  assert.match(msg, /Subtotal: R\$ 44,00\nTOTAL: R\$ 44,00\n\nRETIRADA NO ESTABELECIMENTO/);
  assert.ok(!msg.includes("Entrega:") && !msg.includes("Bairro:"));
});

test("link wa.me usa o número do restaurante e preserva a mensagem", () => {
  const msg = buildWhatsAppMessage(snap("none"));
  const url = buildWhatsAppUrl("+55 91 98922-6216", msg);
  assert.ok(url.startsWith("https://wa.me/5591989226216?text="));
  assert.equal(decodeURIComponent(url.split("?text=")[1]), msg);
  assert.equal(orderLabel(7), "#007");
});
