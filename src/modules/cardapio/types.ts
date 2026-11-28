import type { Catalog, Fulfillment, PricedLine } from "./lib/pricing";

// ---------------------------------------------------------------------------
// Dados do cardápio como o navegador os recebe (já em camelCase)
// ---------------------------------------------------------------------------
export type MenuCategory = { id: string; slug: string; name: string; sortOrder: number; active: boolean };

export type MenuProduct = {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  priceCents: number;
  imageUrl: string | null;
  active: boolean;
  sortOrder: number;
};

export type MenuAddon = {
  id: string;
  categoryId: string;
  name: string;
  priceCents: number;
  active: boolean;
  sortOrder: number;
};

export type MenuOption = {
  id: string;
  productId: string;
  groupName: string;
  name: string;
  active: boolean;
  sortOrder: number;
};

export type MenuZone = { id: string; neighborhood: string; feeCents: number; active: boolean };

export type MenuData = {
  categories: MenuCategory[];
  products: MenuProduct[];
  addons: MenuAddon[];
  options: MenuOption[];
  zones: MenuZone[];
  /** WhatsApp do restaurante, somente dígitos com DDI (ex.: 5591989226216). */
  whatsappNumber: string;
};

/** Converte o cardápio carregado no formato usado pelas regras de preço. */
export function toCatalog(menu: MenuData): Catalog {
  const cat: Catalog = { categories: {}, products: {}, addons: {}, options: {}, zones: {} };
  for (const c of menu.categories) cat.categories[c.id] = { id: c.id, name: c.name, active: c.active };
  for (const p of menu.products) {
    cat.products[p.id] = { id: p.id, categoryId: p.categoryId, name: p.name, priceCents: p.priceCents, active: p.active };
  }
  for (const a of menu.addons) {
    cat.addons[a.id] = { id: a.id, categoryId: a.categoryId, name: a.name, priceCents: a.priceCents, active: a.active };
  }
  for (const o of menu.options) {
    cat.options[o.id] = { id: o.id, productId: o.productId, groupName: o.groupName, name: o.name, active: o.active };
  }
  for (const z of menu.zones) {
    cat.zones[z.id] = { id: z.id, neighborhood: z.neighborhood, feeCents: z.feeCents, active: z.active };
  }
  return cat;
}

// ---------------------------------------------------------------------------
// Pedido
// ---------------------------------------------------------------------------

/** Pedido já salvo e calculado pelo servidor. É a única fonte usada para montar a mensagem do WhatsApp. */
export type OrderSnapshot = {
  id: string;
  number: number;
  customer: {
    name: string;
    phone: string; // só dígitos
    fulfillment: Fulfillment;
    street: string;
    number: string;
    neighborhood: string;
    complement: string;
    notes: string;
  };
  lines: PricedLine[];
  subtotalCents: number;
  deliveryFeeCents: number | null; // null = taxa não configurada ("a combinar")
  totalCents: number;
  whatsappNumber: string;
};

export type OrderStatus =
  | "novo"
  | "em_preparo"
  | "saiu_para_entrega"
  | "pronto_para_retirada"
  | "entregue"
  | "cancelado";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  novo: "Novo",
  em_preparo: "Em preparo",
  saiu_para_entrega: "Saiu para entrega",
  pronto_para_retirada: "Pronto para retirada",
  entregue: "Entregue",
  cancelado: "Cancelado",
};
