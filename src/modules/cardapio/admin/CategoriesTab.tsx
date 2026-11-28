import { useState } from "react";
import { supabase } from "../lib/supabase";
import { formatBRL, parseBRLToCents } from "../lib/format";
import { errMsg, unwrap, unwrapChanged, useLoad } from "./hooks";
import type { Row } from "./hooks";

function slugify(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function CategoriesTab() {
  const [msg, setMsg] = useState<string | null>(null);
  const [newCat, setNewCat] = useState("");
  const [addonCat, setAddonCat] = useState<string>("");
  const [newAddon, setNewAddon] = useState("");
  const [newAddonPrice, setNewAddonPrice] = useState("");

  const { data, error, reload } = useLoad<{ categories: Row[]; addons: Row[] }>(async () => {
    const [c, a] = await Promise.all([
      supabase.from("menu_categories").select("*").order("sort_order"),
      supabase.from("menu_addons").select("*").order("sort_order"),
    ]);
    return { categories: unwrap(c), addons: unwrap(a) };
  });

  async function run(fn: () => Promise<unknown>) {
    try {
      await fn();
      setMsg(null);
      await reload();
    } catch (e) {
      setMsg(errMsg(e));
    }
  }

  if (!data) return <p>{error ?? "Carregando…"}</p>;
  const selectedCat = addonCat || data.categories[0]?.id || "";
  const addons = data.addons.filter((a) => a.category_id === selectedCat);

  return (
    <div>
      {(error || msg) && <p className="cdc-error">{error ?? msg}</p>}

      <h2>Categorias</h2>
      <div className="cdc-table-wrap">
        <table className="cdc-table">
          <thead><tr><th>Nome</th><th>Ordem</th><th>Ativa</th><th></th></tr></thead>
          <tbody>
            {data.categories.map((c) => (
              <tr key={c.id} className={c.active ? "" : "off"}>
                <td>
                  <input key={c.name} defaultValue={c.name} aria-label={`Nome da categoria ${c.name}`}
                    onBlur={(e) => e.target.value.trim() && e.target.value !== c.name &&
                      void run(async () => unwrapChanged(await supabase.from("menu_categories").update({ name: e.target.value.trim() }).eq("id", c.id).select()))} />
                </td>
                <td>
                  <input className="cdc-money" type="number" key={c.sort_order} defaultValue={c.sort_order} aria-label={`Ordem de ${c.name}`}
                    onBlur={(e) => Number(e.target.value) !== c.sort_order &&
                      void run(async () => unwrapChanged(await supabase.from("menu_categories").update({ sort_order: Number(e.target.value) }).eq("id", c.id).select()))} />
                </td>
                <td>
                  <input type="checkbox" checked={c.active} aria-label={`Ativar ${c.name}`}
                    onChange={(e) => void run(async () => unwrapChanged(await supabase.from("menu_categories").update({ active: e.target.checked }).eq("id", c.id).select()))} />
                </td>
                <td className="cdc-actions">
                  <button className="cdc-btn cdc-btn-danger cdc-btn-small"
                    onClick={() => confirm(`Excluir a categoria "${c.name}" e seus adicionais? Só é possível se ela não tiver produtos.`) &&
                      void run(async () => unwrapChanged(await supabase.from("menu_categories").delete().eq("id", c.id).select()))}>
                    Excluir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="cdc-toolbar">
        <input aria-label="Nova categoria" placeholder="Nova categoria" value={newCat} onChange={(e) => setNewCat(e.target.value)} style={{ maxWidth: 260 }} />
        <button className="cdc-btn cdc-btn-gold cdc-btn-small"
          onClick={() => newCat.trim() && void run(async () => {
            const slug = slugify(newCat) || `cat-${Date.now()}`;
            unwrapChanged(await supabase.from("menu_categories").insert({ name: newCat.trim(), slug, sort_order: (data.categories.length + 1) * 10 }).select());
            setNewCat("");
          })}>
          Adicionar categoria
        </button>
      </div>

      <h2>Adicionais por categoria</h2>
      <p className="cdc-note">Cada categoria tem seus próprios adicionais. Um adicional nunca aparece em outra categoria.</p>
      <div className="cdc-toolbar">
        <select aria-label="Categoria dos adicionais" value={selectedCat} onChange={(e) => setAddonCat(e.target.value)}>
          {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="cdc-table-wrap">
        <table className="cdc-table">
          <thead><tr><th>Adicional</th><th>Preço (R$)</th><th>Ativo</th><th></th></tr></thead>
          <tbody>
            {addons.map((a) => (
              <tr key={a.id} className={a.active ? "" : "off"}>
                <td>
                  <input key={a.name} defaultValue={a.name} aria-label={`Nome do adicional ${a.name}`}
                    onBlur={(e) => e.target.value.trim() && e.target.value !== a.name &&
                      void run(async () => unwrapChanged(await supabase.from("menu_addons").update({ name: e.target.value.trim() }).eq("id", a.id).select()))} />
                </td>
                <td>
                  <input className="cdc-money" inputMode="decimal" key={a.price_cents} aria-label={`Preço do adicional ${a.name}`}
                    defaultValue={(a.price_cents / 100).toFixed(2).replace(".", ",")}
                    onBlur={(e) => {
                      const c = parseBRLToCents(e.target.value);
                      if (c === null) return setMsg("Preço inválido. Use o formato 3,00.");
                      if (c !== a.price_cents) void run(async () => unwrapChanged(await supabase.from("menu_addons").update({ price_cents: c }).eq("id", a.id).select()));
                    }} />
                </td>
                <td>
                  <input type="checkbox" checked={a.active} aria-label={`Ativar adicional ${a.name}`}
                    onChange={(e) => void run(async () => unwrapChanged(await supabase.from("menu_addons").update({ active: e.target.checked }).eq("id", a.id).select()))} />
                </td>
                <td className="cdc-actions">
                  <button className="cdc-btn cdc-btn-danger cdc-btn-small"
                    onClick={() => confirm(`Excluir o adicional "${a.name}" (${formatBRL(a.price_cents)})?`) &&
                      void run(async () => unwrapChanged(await supabase.from("menu_addons").delete().eq("id", a.id).select()))}>
                    Excluir
                  </button>
                </td>
              </tr>
            ))}
            {addons.length === 0 && <tr><td colSpan={4}>Nenhum adicional nesta categoria.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="cdc-toolbar">
        <input aria-label="Novo adicional" placeholder="Novo adicional" value={newAddon} onChange={(e) => setNewAddon(e.target.value)} style={{ maxWidth: 220 }} />
        <input aria-label="Preço do novo adicional" placeholder="3,00" inputMode="decimal" value={newAddonPrice} onChange={(e) => setNewAddonPrice(e.target.value)} style={{ maxWidth: 110 }} />
        <button className="cdc-btn cdc-btn-gold cdc-btn-small"
          onClick={() => {
            const cents = parseBRLToCents(newAddonPrice);
            if (!newAddon.trim() || cents === null) return setMsg("Informe o nome e o preço (ex.: 3,00).");
            void run(async () => {
              unwrapChanged(await supabase.from("menu_addons").insert({ category_id: selectedCat, name: newAddon.trim(), price_cents: cents, sort_order: (addons.length + 1) * 10 }).select());
              setNewAddon(""); setNewAddonPrice("");
            });
          }}>
          Adicionar adicional
        </button>
      </div>
    </div>
  );
}
