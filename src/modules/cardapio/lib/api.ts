import { supabase } from "./supabase";
import type { CustomerInput, LineInput } from "./pricing";
import type { MenuData, OrderSnapshot } from "../types";

export type CreateOrderInput = {
  customer: CustomerInput & { zoneId: string | null };
  lines: LineInput[];
  website?: string; // honeypot
};

export class ApiError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

/** Contrato usado pela interface. Permite trocar a fonte de dados em testes. */
export interface CardapioApi {
  loadMenu(): Promise<MenuData>;
  createOrder(input: CreateOrderInput): Promise<OrderSnapshot>;
  markWhatsappOpened(orderId: string): Promise<void>;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export const supabaseApi: CardapioApi = {
  async loadMenu() {
    const [cats, prods, adds, opts, zones, settings] = await Promise.all([
      supabase.from("menu_categories").select("*").eq("active", true).order("sort_order"),
      supabase.from("menu_products").select("*").eq("active", true).order("sort_order"),
      supabase.from("menu_addons").select("*").eq("active", true).order("sort_order"),
      supabase.from("menu_product_options").select("*").eq("active", true).order("sort_order"),
      supabase.from("delivery_zones").select("*").eq("active", true).order("neighborhood"),
      supabase.from("store_settings").select("whatsapp_number").eq("id", true).single(),
    ]);
    for (const r of [cats, prods, adds, opts, zones, settings]) {
      if (r.error) throw new ApiError("load_failed", "Não foi possível carregar o cardápio.");
    }
    const s: any = settings.data;
    return {
      categories: (cats.data as any[]).map((c) => ({
        id: c.id, slug: c.slug, name: c.name, sortOrder: c.sort_order, active: c.active,
      })),
      products: (prods.data as any[]).map((p) => ({
        id: p.id, categoryId: p.category_id, name: p.name, description: p.description,
        priceCents: p.price_cents, imageUrl: p.image_url, active: p.active, sortOrder: p.sort_order,
      })),
      addons: (adds.data as any[]).map((a) => ({
        id: a.id, categoryId: a.category_id, name: a.name, priceCents: a.price_cents,
        active: a.active, sortOrder: a.sort_order,
      })),
      options: (opts.data as any[]).map((o) => ({
        id: o.id, productId: o.product_id, groupName: o.group_name, name: o.name,
        active: o.active, sortOrder: o.sort_order,
      })),
      zones: (zones.data as any[]).map((z) => ({
        id: z.id, neighborhood: z.neighborhood, feeCents: z.fee_cents, active: z.active,
      })),
      whatsappNumber: s.whatsapp_number,
    };
  },

  async createOrder(input) {
    const { data, error } = await supabase.functions.invoke("create-order", { body: input });
    if (error) {
      let code = "internal";
      let message = "Não foi possível registrar o pedido. Tente novamente.";
      const ctx = (error as any).context;
      if (ctx && typeof ctx.json === "function") {
        try {
          const j = await ctx.json();
          code = j.error ?? code;
          message = j.message ?? message;
        } catch {
          /* mantém a mensagem padrão */
        }
      }
      throw new ApiError(code, message);
    }
    return data as OrderSnapshot;
  },

  async markWhatsappOpened(orderId) {
    await supabase.rpc("mark_whatsapp_opened", { p_order_id: orderId });
  },
};
