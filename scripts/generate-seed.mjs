// Gera supabase/migrations/20261125000002_cardapio_seed.sql a partir de scripts/menu-data.json
// Uso: node scripts/generate-seed.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "scripts", "menu-data.json"), "utf8"));
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";

const lines = [];
lines.push("-- GERADO por scripts/generate-seed.mjs a partir de scripts/menu-data.json. Não edite à mão.");
lines.push("-- Idempotente: pode ser executado mais de uma vez sem duplicar nada.", "");

data.categories.forEach((cat, ci) => {
  lines.push(
    `insert into public.menu_categories (slug, name, sort_order) values (${q(cat.slug)}, ${q(cat.name)}, ${(ci + 1) * 10})`,
    `  on conflict (slug) do nothing;`,
  );
  cat.products.forEach((p, pi) => {
    lines.push(
      `insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)`,
      `  select c.id, ${q(p.name)}, ${p.description ? q(p.description) : "null"}, ${p.cents}, ${p.image ? q(p.image) : "null"}, ${(pi + 1) * 10}`,
      `  from public.menu_categories c where c.slug = ${q(cat.slug)}`,
      `  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = ${q(p.name)});`,
    );
  });
  cat.addons.forEach((a, ai) => {
    lines.push(
      `insert into public.menu_addons (category_id, name, price_cents, sort_order)`,
      `  select c.id, ${q(a.name)}, ${a.cents}, ${(ai + 1) * 10}`,
      `  from public.menu_categories c where c.slug = ${q(cat.slug)}`,
      `  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = ${q(a.name)});`,
    );
  });
  lines.push("");
});

const out = join(root, "supabase", "migrations", "20261125000002_cardapio_seed.sql");
writeFileSync(out, lines.join("\n"));
console.log("Seed gerado em", out);
