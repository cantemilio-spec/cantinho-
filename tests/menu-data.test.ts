// Confere scripts/menu-data.json contra os preços lidos diretamente do PDF do cardápio
// (colunas de preço, na ordem em que aparecem em cada página) e contra a lista do cliente.
// Rodar: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync(new URL("../scripts/menu-data.json", import.meta.url), "utf8"));
const bySlug = (slug: string) => data.categories.find((c: any) => c.slug === slug);

// Preços em reais, na ordem do PDF (páginas 2, 4, 6, 8, 10).
const PDF = {
  paes: [3, 7, 6, 9, 6, 12, 9, 12, 11, 14, 13, 16, 21],
  "tapiocas-salgadas": [5, 9, 8, 12, 8, 16, 10, 14, 13, 17, 14, 13, 20],
  "tapiocas-doces": [10, 13, 8, 9, 13, 14, 12, 15, 16, 20, 18],
  cuscuz: [9, 8, 8, 12, 11, 14, 14, 17, 16, 19, 22],
  bebidas: [4, 4, 8, 12, 6, 8, 8, 10, 3, 6, 6],
} as Record<string, number[]>;

const PDF_ADDONS = {
  paes: [1, 4, 3, 3, 5],
  "tapiocas-salgadas": [1, 4, 3, 3, 5],
  "tapiocas-doces": [3, 3, 3, 6],
  cuscuz: [1, 4, 3, 3, 5, 4],
  bebidas: [],
} as Record<string, number[]>;

test("5 categorias, 59 produtos, 20 adicionais", () => {
  assert.equal(data.categories.length, 5);
  assert.equal(data.categories.reduce((n: number, c: any) => n + c.products.length, 0), 59);
  assert.equal(data.categories.reduce((n: number, c: any) => n + c.addons.length, 0), 20);
});

for (const slug of Object.keys(PDF)) {
  test(`preços de produtos idênticos ao PDF: ${slug}`, () => {
    const got = bySlug(slug).products.map((p: any) => p.cents);
    assert.deepEqual(got, PDF[slug].map((v) => v * 100));
  });
  test(`preços de adicionais idênticos ao PDF: ${slug}`, () => {
    const got = bySlug(slug).addons.map((a: any) => a.cents);
    assert.deepEqual(got, PDF_ADDONS[slug].map((v) => v * 100));
  });
}

test("descrições existem somente nos Completões/Completona, exatamente como no PDF", () => {
  const withDesc: string[] = [];
  for (const c of data.categories) {
    for (const p of c.products) {
      if (p.description) {
        withDesc.push(`${c.slug}:${p.name}`);
        const expected = p.name.endsWith("calabresa")
          ? "Calabresa, queijo, presunto, ovo, carne de hambúrguer e cebola."
          : "Queijo, presunto, ovo, carne de hambúrguer e cebola.";
        assert.equal(p.description, expected);
      }
    }
  }
  assert.deepEqual(withDesc, [
    "paes:Completão",
    "paes:Completão com calabresa",
    "tapiocas-salgadas:Completona",
    "cuscuz:Completão",
    "cuscuz:Completão com calabresa",
  ]);
});

test("nenhum sabor/marca foi inventado (bebidas sem adicionais, nomes genéricos)", () => {
  const names = bySlug("bebidas").products.map((p: any) => p.name);
  assert.ok(names.includes("Suco natural"));
  assert.ok(names.includes("Refrigerantes"));
  assert.ok(!names.some((n: string) => /acerola|coca|guaran|fanta|sprite|laranja/i.test(n)));
});

test("seed SQL tem 59 inserts de produto e 20 de adicional", () => {
  const sql = readFileSync(
    new URL("../supabase/migrations/20261125000002_cardapio_seed.sql", import.meta.url),
    "utf8",
  );
  assert.equal((sql.match(/insert into public\.menu_products/g) ?? []).length, 59);
  assert.equal((sql.match(/insert into public\.menu_addons/g) ?? []).length, 20);
});
