/**
 * Regras de preço e validação do pedido — Cantinho do Café Belém.
 *
 * ATENÇÃO: este arquivo existe em DUAS cópias idênticas:
 *   - src/modules/cardapio/lib/pricing.ts            (prévia no navegador)
 *   - supabase/functions/create-order/pricing.ts     (cálculo oficial no servidor)
 * O teste tests/pricing.test.ts falha se as cópias divergirem.
 *
 * Sem imports de propósito: roda no navegador (Vite), no Deno (Edge Function) e no Node (testes).
 * Todos os valores monetários são inteiros em centavos.
 */

export type CatalogCategory = { id: string; name: string; active: boolean };

export type CatalogProduct = {
  id: string;
  categoryId: string;
  name: string;
  priceCents: number;
  active: boolean;
};

export type CatalogAddon = {
  id: string;
  categoryId: string;
  name: string;
  priceCents: number;
  active: boolean;
};

export type CatalogOption = {
  id: string;
  productId: string;
  groupName: string;
  name: string;
  active: boolean;
};

export type CatalogZone = {
  id: string;
  neighborhood: string;
  feeCents: number;
  active: boolean;
};

export type Catalog = {
  categories: Record<string, CatalogCategory>;
  products: Record<string, CatalogProduct>;
  addons: Record<string, CatalogAddon>;
  options: Record<string, CatalogOption>;
  zones: Record<string, CatalogZone>;
};

export type LineInput = {
  productId: string;
  quantity: number;
  addons: { addonId: string; quantity: number }[];
  optionIds: string[];
  notes?: string;
};

export type PricedAddon = {
  addonId: string;
  name: string;
  unitPriceCents: number;
  quantity: number; // por unidade do produto
};

export type PricedLine = {
  productId: string;
  productName: string;
  categoryName: string;
  unitPriceCents: number; // preço base do produto
  quantity: number;
  addons: PricedAddon[];
  options: { group: string; name: string }[];
  notes: string;
  addonsPerUnitCents: number;
  lineTotalCents: number; // (base + adicionais) * quantidade
};

export type Fulfillment = "entrega" | "retirada";

export type PricedOrder = {
  lines: PricedLine[];
  subtotalCents: number;
  /** null = taxa "a definir" (nenhuma taxa cadastrada pelo administrador) */
  deliveryFeeCents: number | null;
  zoneNeighborhood: string | null;
  totalCents: number;
};

export const LIMITS = {
  maxLines: 40,
  maxQuantity: 50,
  maxAddonQuantity: 10,
  maxNotes: 300,
  maxGeneralNotes: 500,
};

export class PricingError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "PricingError";
    this.code = code;
  }
}

function isPositiveInt(n: unknown, max: number): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= max;
}

export function hasActiveZones(catalog: Catalog): boolean {
  return Object.values(catalog.zones).some((z) => z.active);
}

/** Adicionais que podem aparecer para um produto: SOMENTE os da categoria dele. */
export function addonsForProduct(catalog: Catalog, productId: string): CatalogAddon[] {
  const product = catalog.products[productId];
  if (!product) return [];
  return Object.values(catalog.addons).filter(
    (a) => a.active && a.categoryId === product.categoryId,
  );
}

/** Grupos de opções (ex.: sabor) configurados pelo administrador para o produto. */
export function optionGroupsForProduct(
  catalog: Catalog,
  productId: string,
): { group: string; options: CatalogOption[] }[] {
  const groups: Record<string, CatalogOption[]> = {};
  for (const o of Object.values(catalog.options)) {
    if (o.productId === productId && o.active) {
      (groups[o.groupName] ||= []).push(o);
    }
  }
  return Object.keys(groups).map((group) => ({ group, options: groups[group] }));
}

/** Preço de uma linha. Lança PricingError se qualquer coisa não bater com o catálogo. */
export function priceLine(catalog: Catalog, input: LineInput): PricedLine {
  const product = catalog.products[input.productId];
  if (!product || !product.active) {
    throw new PricingError("product_unavailable", "Produto indisponível.");
  }
  const category = catalog.categories[product.categoryId];
  if (!category || !category.active) {
    throw new PricingError("product_unavailable", "Categoria indisponível.");
  }
  if (!isPositiveInt(input.quantity, LIMITS.maxQuantity)) {
    throw new PricingError("bad_quantity", "Quantidade inválida.");
  }
  const notes = (input.notes ?? "").trim();
  if (notes.length > LIMITS.maxNotes) {
    throw new PricingError("notes_too_long", "Observação muito longa.");
  }

  const seenAddons: Record<string, boolean> = {};
  const addons: PricedAddon[] = [];
  for (const a of input.addons ?? []) {
    const addon = catalog.addons[a.addonId];
    if (!addon || !addon.active) {
      throw new PricingError("addon_unavailable", "Adicional indisponível.");
    }
    // Regra de ouro: adicional só vale na própria categoria.
    if (addon.categoryId !== product.categoryId) {
      throw new PricingError("addon_wrong_category", "Adicional não pertence a esta categoria.");
    }
    if (seenAddons[a.addonId]) {
      throw new PricingError("addon_duplicated", "Adicional repetido.");
    }
    seenAddons[a.addonId] = true;
    if (!isPositiveInt(a.quantity, LIMITS.maxAddonQuantity)) {
      throw new PricingError("bad_quantity", "Quantidade de adicional inválida.");
    }
    addons.push({
      addonId: addon.id,
      name: addon.name,
      unitPriceCents: addon.priceCents,
      quantity: a.quantity,
    });
  }

  // Opções (sabor etc.): uma por grupo; grupos existentes são obrigatórios.
  const groups = optionGroupsForProduct(catalog, product.id);
  const chosen: { group: string; name: string }[] = [];
  const seenIds: Record<string, boolean> = {};
  for (const id of input.optionIds ?? []) {
    const opt = catalog.options[id];
    if (!opt || !opt.active || opt.productId !== product.id) {
      throw new PricingError("option_unavailable", "Opção indisponível.");
    }
    if (seenIds[id]) throw new PricingError("option_duplicated", "Opção repetida.");
    seenIds[id] = true;
    if (chosen.some((c) => c.group === opt.groupName)) {
      throw new PricingError("option_duplicated", "Escolha apenas uma opção por grupo.");
    }
    chosen.push({ group: opt.groupName, name: opt.name });
  }
  for (const g of groups) {
    if (!chosen.some((c) => c.group === g.group)) {
      throw new PricingError("option_required", `Escolha: ${g.group}.`);
    }
  }

  let addonsPerUnitCents = 0;
  for (const a of addons) addonsPerUnitCents += a.unitPriceCents * a.quantity;

  return {
    productId: product.id,
    productName: product.name,
    categoryName: category.name,
    unitPriceCents: product.priceCents,
    quantity: input.quantity,
    addons,
    options: chosen,
    notes,
    addonsPerUnitCents,
    lineTotalCents: (product.priceCents + addonsPerUnitCents) * input.quantity,
  };
}

/** Preço do pedido inteiro, incluindo taxa de entrega vinda SOMENTE do cadastro do administrador. */
export function priceOrder(
  catalog: Catalog,
  lines: LineInput[],
  delivery: { fulfillment: Fulfillment; zoneId?: string | null },
): PricedOrder {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new PricingError("empty_cart", "O carrinho está vazio.");
  }
  if (lines.length > LIMITS.maxLines) {
    throw new PricingError("too_many_lines", "Itens demais no pedido.");
  }
  const priced = lines.map((l) => priceLine(catalog, l));
  const subtotalCents = priced.reduce((sum, l) => sum + l.lineTotalCents, 0);

  let deliveryFeeCents: number | null = 0;
  let zoneNeighborhood: string | null = null;
  if (delivery.fulfillment === "entrega") {
    if (hasActiveZones(catalog)) {
      const zone = delivery.zoneId ? catalog.zones[delivery.zoneId] : undefined;
      if (!zone || !zone.active) {
        throw new PricingError("zone_required", "Escolha um bairro atendido.");
      }
      deliveryFeeCents = zone.feeCents;
      zoneNeighborhood = zone.neighborhood;
    } else {
      deliveryFeeCents = null; // nenhuma taxa cadastrada: "A definir"
    }
  } else if (delivery.fulfillment !== "retirada") {
    throw new PricingError("bad_fulfillment", "Modalidade inválida.");
  }

  return {
    lines: priced,
    subtotalCents,
    deliveryFeeCents,
    zoneNeighborhood,
    totalCents: subtotalCents + (deliveryFeeCents ?? 0),
  };
}

// ---------------------------------------------------------------------------
// Validação dos dados do cliente
// ---------------------------------------------------------------------------

export type CustomerInput = {
  name: string;
  phone: string;
  fulfillment: Fulfillment;
  street: string;
  number: string;
  neighborhood: string;
  complement: string;
  notes: string;
};

/** Normaliza telefone brasileiro para só dígitos (DDD + número); null se inválido. */
export function normalizePhone(raw: string): string | null {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2);
  if (d.length !== 10 && d.length !== 11) return null;
  if (d.length === 11 && d[2] !== "9") return null;
  return d;
}

export function formatPhone(digits: string): string {
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return digits;
}

/** Retorna lista de erros (vazia = ok). Não altera o objeto. */
export function validateCustomer(c: CustomerInput): string[] {
  const errors: string[] = [];
  const name = (c.name ?? "").trim();
  if (name.length < 2 || name.length > 80) errors.push("Informe seu nome.");
  if (!normalizePhone(c.phone)) errors.push("Informe um telefone válido com DDD.");
  if (c.fulfillment !== "entrega" && c.fulfillment !== "retirada") {
    errors.push("Escolha entrega ou retirada.");
  }
  if (c.fulfillment === "entrega") {
    if ((c.street ?? "").trim().length < 3) errors.push("Informe o endereço.");
    if ((c.number ?? "").trim().length < 1) errors.push("Informe o número da residência.");
    if ((c.neighborhood ?? "").trim().length < 2) errors.push("Informe o bairro.");
  }
  for (const f of ["street", "number", "neighborhood", "complement"] as const) {
    if ((c[f] ?? "").length > 120) errors.push("Texto muito longo em " + f + ".");
  }
  if ((c.notes ?? "").length > LIMITS.maxGeneralNotes) errors.push("Observações muito longas.");
  return errors;
}
