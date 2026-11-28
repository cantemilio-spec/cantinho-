import { useState } from "react";
import { supabase } from "../lib/supabase";
import { formatBRL, parseBRLToCents } from "../lib/format";
import { errMsg, unwrap, unwrapChanged, useLoad } from "./hooks";
import type { Row } from "./hooks";

type Data = { categories: Row[]; products: Row[]; options: Row[] };

export function ProductsTab() {
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const { data, error, reload } = useLoad<Data>(async () => {
    const [c, p, o] = await Promise.all([
      supabase.from("menu_categories").select("*").order("sort_order"),
      supabase.from("menu_products").select("*").order("sort_order"),
      supabase.from("menu_product_options").select("*").order("sort_order"),
    ]);
    return { categories: unwrap(c), products: unwrap(p), options: unwrap(o) };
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

  async function savePrice(p: Row, text: string) {
    const cents = parseBRLToCents(text);
    if (cents === null) return setMsg(`Preço inválido para "${p.name}". Use o formato 12,50.`);
    if (cents === p.price_cents) return;
    await run(async () => unwrapChanged(await supabase.from("menu_products").update({ price_cents: cents }).eq("id", p.id).select()));
  }

  if (!data) return <p>{error ?? "Carregando…"}</p>;

  return (
    <div>
      <div className="cdc-toolbar">
        <button className="cdc-btn cdc-btn-gold cdc-btn-small" onClick={() => setEditing("new")}>+ Novo produto</button>
      </div>
      {(error || msg) && <p className="cdc-error">{error ?? msg}</p>}
      <p className="cdc-note">Para mudar um preço, edite o valor e saia do campo (ou aperte Enter). Nada é preciso alterar no código.</p>

      {data.categories.map((c) => {
        const items = data.products.filter((p) => p.category_id === c.id);
        return (
          <section key={c.id}>
            <h2>{c.name}{!c.active && " (categoria desativada)"}</h2>
            <div className="cdc-table-wrap">
              <table className="cdc-table">
                <thead><tr><th></th><th>Produto</th><th>Preço (R$)</th><th>Ativo</th><th></th></tr></thead>
                <tbody>
                  {items.map((p) => (
                    <tr key={p.id} className={p.active ? "" : "off"}>
                      <td><span className="cdc-thumb-sm">{p.image_url && <img className="cdc-img" src={p.image_url} alt="" />}</span></td>
                      <td>{p.name}</td>
                      <td>
                        <input
                          className="cdc-money" inputMode="decimal" aria-label={`Preço de ${p.name}`}
                          key={p.price_cents} defaultValue={(p.price_cents / 100).toFixed(2).replace(".", ",")}
                          onBlur={(e) => void savePrice(p, e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                        />
                      </td>
                      <td>
                        <input type="checkbox" aria-label={`Ativar ${p.name}`} checked={p.active}
                          onChange={(e) => void run(async () => unwrapChanged(await supabase.from("menu_products").update({ active: e.target.checked }).eq("id", p.id).select()))} />
                      </td>
                      <td className="cdc-actions">
                        <button className="cdc-btn cdc-btn-ghost cdc-btn-small" onClick={() => setEditing(p)}>Editar</button>{" "}
                        <button className="cdc-btn cdc-btn-danger cdc-btn-small"
                          onClick={() => {
                            if (confirm(`Excluir "${p.name}"? Pedidos antigos continuam no histórico.`)) {
                              void run(async () => unwrapChanged(await supabase.from("menu_products").delete().eq("id", p.id).select()));
                            }
                          }}>Excluir</button>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && <tr><td colSpan={5}>Nenhum produto nesta categoria.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      {editing && (
        <ProductEditor
          product={editing === "new" ? null : editing}
          categories={data.categories}
          options={editing === "new" ? [] : data.options.filter((o) => o.product_id === editing.id)}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await reload(); }}
          onOptionsChanged={reload}
        />
      )}
    </div>
  );
}

function ProductEditor({
  product, categories, options, onClose, onSaved, onOptionsChanged,
}: {
  product: Row | null;
  categories: Row[];
  options: Row[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  onOptionsChanged: () => Promise<void>;
}) {
  const [name, setName] = useState<string>(product?.name ?? "");
  const [description, setDescription] = useState<string>(product?.description ?? "");
  const [price, setPrice] = useState<string>(product ? (product.price_cents / 100).toFixed(2).replace(".", ",") : "");
  const [categoryId, setCategoryId] = useState<string>(product?.category_id ?? categories[0]?.id ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(product?.image_url ?? null);
  const [active, setActive] = useState<boolean>(product?.active ?? true);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [optGroup, setOptGroup] = useState("Sabor");
  const [optName, setOptName] = useState("");

  async function upload(file: File) {
    if (!file.type.startsWith("image/")) return setErr("Envie um arquivo de imagem (JPG, PNG ou WebP).");
    if (file.size > 5 * 1024 * 1024) return setErr("A imagem deve ter no máximo 5 MB.");
    setBusy(true);
    try {
      const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || "jpg"}`;
      const up = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) throw up.error;
      setImageUrl(supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl);
      setErr(null);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    const cents = parseBRLToCents(price);
    if (name.trim().length === 0) return setErr("Informe o nome do produto.");
    if (cents === null) return setErr("Informe o preço no formato 12,50.");
    if (!categoryId) return setErr("Escolha a categoria.");
    setBusy(true);
    try {
      const row = { name: name.trim(), description: description.trim() || null, price_cents: cents, category_id: categoryId, image_url: imageUrl, active };
      if (product) unwrapChanged(await supabase.from("menu_products").update(row).eq("id", product.id).select());
      else unwrapChanged(await supabase.from("menu_products").insert(row).select());
      await onSaved();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function addOption() {
    if (!product || !optName.trim() || !optGroup.trim()) return;
    try {
      unwrapChanged(await supabase.from("menu_product_options").insert({ product_id: product.id, group_name: optGroup.trim(), name: optName.trim() }).select());
      setOptName("");
      await onOptionsChanged();
    } catch (e) {
      setErr(errMsg(e));
    }
  }

  return (
    <div className="cdc-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cdc-sheet cdc-sheet-wide" role="dialog" aria-modal="true" aria-label="Editar produto">
        <header className="cdc-sheet-head">
          <h2>{product ? "Editar produto" : "Novo produto"}</h2>
          <button className="cdc-icon-btn" aria-label="Fechar" onClick={onClose}>✕</button>
        </header>
        <div className="cdc-sheet-body">
          {err && <p className="cdc-error">{err}</p>}
          <div className="cdc-formgrid">
            <label className="cdc-field"><span className="cdc-label">Nome</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label className="cdc-field"><span className="cdc-label">Preço (R$)</span><input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="12,50" /></label>
            <label className="cdc-field"><span className="cdc-label">Categoria</span>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="cdc-choice"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /><span>Produto ativo (visível no cardápio)</span></label>
          </div>
          <label className="cdc-field"><span className="cdc-label">Descrição <em>opcional</em></span>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>

          <div className="cdc-field">
            <span className="cdc-label">Fotografia</span>
            <div className="cdc-row">
              <span className="cdc-thumb-sm">{imageUrl && <img className="cdc-img" src={imageUrl} alt="" />}</span>
              <input type="file" accept="image/*" aria-label="Enviar foto" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
              {imageUrl && <button className="cdc-link-btn" onClick={() => setImageUrl(null)}>Remover foto</button>}
            </div>
            <p className="cdc-hint">Sem foto, o cardápio mostra uma imagem ilustrativa. Use somente fotos do próprio restaurante.</p>
          </div>

          {product && (
            <div className="cdc-field">
              <span className="cdc-label">Opções sem custo (ex.: sabor)</span>
              <p className="cdc-hint">Se cadastrar opções, o cliente precisa escolher uma antes de adicionar ao carrinho. O preço não muda.</p>
              {options.map((o) => (
                <div className="cdc-addon" key={o.id}>
                  <div><strong>{o.name}</strong><span>{o.group_name}</span></div>
                  <button className="cdc-btn cdc-btn-danger cdc-btn-small"
                    onClick={() => void (async () => { try { unwrapChanged(await supabase.from("menu_product_options").delete().eq("id", o.id).select()); await onOptionsChanged(); } catch (e) { setErr(errMsg(e)); } })()}>
                    Remover
                  </button>
                </div>
              ))}
              <div className="cdc-row" style={{ marginTop: 8 }}>
                <input aria-label="Grupo da opção" value={optGroup} onChange={(e) => setOptGroup(e.target.value)} style={{ maxWidth: 140 }} />
                <input aria-label="Nome da opção" value={optName} onChange={(e) => setOptName(e.target.value)} placeholder="Nome da opção" />
                <button className="cdc-btn cdc-btn-ghost cdc-btn-small" onClick={() => void addOption()}>Adicionar</button>
              </div>
            </div>
          )}
        </div>
        <footer className="cdc-sheet-foot">
          <div className="cdc-foot-row">
            <button className="cdc-btn cdc-btn-ghost" onClick={onClose}>Cancelar</button>
            <button className="cdc-btn cdc-btn-gold cdc-grow" disabled={busy} onClick={() => void save()}>
              {busy ? "Salvando…" : product ? `Salvar (${formatBRL(parseBRLToCents(price) ?? 0)})` : "Criar produto"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
