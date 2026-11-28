// Edge Function `create-order` (Deno / Supabase).
//
// Recebe SOMENTE ids e quantidades do navegador. Todos os preços, adicionais, taxa de entrega
// e totais são recalculados aqui, a partir do banco. Valores de preço enviados pelo cliente
// são ignorados.
//
// Deploy:  supabase functions deploy create-order
// Variáveis: SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem automaticamente nas Edge Functions.
//            ALLOWED_ORIGINS (opcional): "https://seudominio.com,https://xxx.pages.dev"

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import {
  priceOrder,
  validateCustomer,
  normalizePhone,
  PricingError,
  type Catalog,
  type CustomerInput,
  type LineInput,
} from "./pricing.ts";

type Body = {
  customer?: Partial<CustomerInput> & { zoneId?: string | null };
  lines?: LineInput[];
  website?: string; // honeypot: humanos não preenchem
};

const allowed = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allow = allowed.length === 0 ? "*" : allowed.includes(origin) ? origin : allowed[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, 405, { error: "method_not_allowed" });

  const raw = await req.text();
  if (raw.length > 60_000) return json(req, 413, { error: "payload_too_large" });
  let body: Body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(req, 400, { error: "invalid_json" });
  }
  if (body.website) return json(req, 400, { error: "invalid_request" }); // honeypot
  if (!body.customer || !Array.isArray(body.lines)) return json(req, 400, { error: "invalid_request" });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  try {
    // ---- WhatsApp do restaurante ----
    const { data: settings, error: sErr } = await supabase
      .from("store_settings")
      .select("whatsapp_number")
      .eq("id", true)
      .single();
    if (sErr || !settings) throw new Error("settings_unavailable");

    // ---- catálogo (apenas o que está ativo) ----
    const [cats, prods, adds, opts, zones] = await Promise.all([
      supabase.from("menu_categories").select("id,name,active"),
      supabase.from("menu_products").select("id,category_id,name,price_cents,active"),
      supabase.from("menu_addons").select("id,category_id,name,price_cents,active"),
      supabase.from("menu_product_options").select("id,product_id,group_name,name,active"),
      supabase.from("delivery_zones").select("id,neighborhood,fee_cents,active"),
    ]);
    for (const r of [cats, prods, adds, opts, zones]) if (r.error) throw r.error;

    const catalog: Catalog = { categories: {}, products: {}, addons: {}, options: {}, zones: {} };
    for (const c of cats.data!) catalog.categories[c.id] = { id: c.id, name: c.name, active: c.active };
    for (const p of prods.data!) {
      catalog.products[p.id] = {
        id: p.id, categoryId: p.category_id, name: p.name, priceCents: p.price_cents, active: p.active,
      };
    }
    for (const a of adds.data!) {
      catalog.addons[a.id] = {
        id: a.id, categoryId: a.category_id, name: a.name, priceCents: a.price_cents, active: a.active,
      };
    }
    for (const o of opts.data!) {
      catalog.options[o.id] = {
        id: o.id, productId: o.product_id, groupName: o.group_name, name: o.name, active: o.active,
      };
    }
    for (const z of zones.data!) {
      catalog.zones[z.id] = { id: z.id, neighborhood: z.neighborhood, feeCents: z.fee_cents, active: z.active };
    }

    // ---- cálculo oficial ----
    const c = body.customer;
    const fulfillment = c.fulfillment === "retirada" ? "retirada" : c.fulfillment === "entrega" ? "entrega" : null;
    if (!fulfillment) throw new PricingError("bad_fulfillment", "Modalidade inválida.");

    // Só id/quantidade/opções/observação passam adiante; qualquer outro campo é descartado.
    const lines: LineInput[] = body.lines.map((l) => ({
      productId: String(l?.productId ?? ""),
      quantity: Number(l?.quantity),
      addons: Array.isArray(l?.addons)
        ? l.addons.map((a) => ({ addonId: String(a?.addonId ?? ""), quantity: Number(a?.quantity) }))
        : [],
      optionIds: Array.isArray(l?.optionIds) ? l.optionIds.map(String) : [],
      notes: typeof l?.notes === "string" ? l.notes : "",
    }));

    const priced = priceOrder(catalog, lines, { fulfillment, zoneId: c.zoneId ?? null });

    const phone = normalizePhone(String(c.phone ?? ""));
    const customer: CustomerInput = {
      name: String(c.name ?? "").trim(),
      phone: phone ?? "",
      fulfillment,
      street: String(c.street ?? "").trim(),
      number: String(c.number ?? "").trim(),
      // Com bairros cadastrados, o bairro vem do cadastro do administrador, não do navegador.
      neighborhood: priced.zoneNeighborhood ?? String(c.neighborhood ?? "").trim(),
      complement: String(c.complement ?? "").trim(),
      notes: String(c.notes ?? "").trim(),
    };
    const errors = validateCustomer(customer);
    if (errors.length > 0) return json(req, 422, { error: "invalid_customer", message: errors[0], errors });

    // ---- grava tudo em uma transação ----
    const { data: created, error: rpcErr } = await supabase.rpc("create_order_atomic", {
      p_order: {
        customer_name: customer.name,
        customer_phone: customer.phone,
        fulfillment: customer.fulfillment,
        street: customer.fulfillment === "entrega" ? customer.street : "",
        house_number: customer.fulfillment === "entrega" ? customer.number : "",
        neighborhood: customer.fulfillment === "entrega" ? customer.neighborhood : "",
        complement: customer.complement,
        // Só vai se o servidor validou o bairro/taxa contra o cadastro do administrador.
        delivery_zone_id: priced.zoneNeighborhood !== null ? c.zoneId ?? null : null,
        notes: customer.notes,
        subtotal_cents: priced.subtotalCents,
        delivery_fee_cents: priced.deliveryFeeCents,
        total_cents: priced.totalCents,
      },
      p_items: priced.lines.map((l) => ({
        product_id: l.productId,
        product_name: l.productName,
        category_name: l.categoryName,
        unit_price_cents: l.unitPriceCents,
        quantity: l.quantity,
        notes: l.notes,
        line_total_cents: l.lineTotalCents,
        addons: l.addons.map((a) => ({
          addon_id: a.addonId, name: a.name, unit_price_cents: a.unitPriceCents, quantity: a.quantity,
        })),
        options: l.options,
      })),
    });
    if (rpcErr || !created) throw rpcErr ?? new Error("order_not_created");

    // O pedido já está salvo, mesmo que o cliente nunca envie a mensagem no WhatsApp.
    return json(req, 200, {
      id: created.id,
      number: created.number,
      customer,
      lines: priced.lines,
      subtotalCents: priced.subtotalCents,
      deliveryFeeCents: priced.deliveryFeeCents,
      totalCents: priced.totalCents,
      whatsappNumber: settings.whatsapp_number,
    });
  } catch (e) {
    if (e instanceof PricingError) return json(req, 422, { error: e.code, message: e.message });
    console.error("create-order failed", e);
    return json(req, 500, { error: "internal", message: "Não foi possível registrar o pedido. Tente novamente." });
  }
});
