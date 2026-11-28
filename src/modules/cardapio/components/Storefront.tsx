import { useMemo, useState } from "react";
import type { LineInput } from "../lib/pricing";
import { toCatalog } from "../types";
import type { MenuData, MenuProduct } from "../types";
import { cartCount, cartSubtotal, viewCart } from "../lib/cart";
import type { CartAction, CartLine } from "../lib/cart";
import { formatBRL } from "../lib/format";
import { BeanDivider, ProductImage } from "./Art";
import { CartSheet } from "./CartSheet";
import { ProductModal } from "./ProductModal";

const LOGO = "/cardapio/logo.png";

export function Storefront({
  menu,
  lines,
  dispatch,
  onCheckout,
}: {
  menu: MenuData;
  lines: CartLine[];
  dispatch: (a: CartAction) => void;
  onCheckout: () => void;
}) {
  const catalog = useMemo(() => toCatalog(menu), [menu]);
  const [selected, setSelected] = useState<MenuProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const categories = [...menu.categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const productsOf = (categoryId: string) =>
    menu.products.filter((p) => p.categoryId === categoryId).sort((a, b) => a.sortOrder - b.sortOrder);

  const view = viewCart(lines, catalog);
  const count = cartCount(lines);
  const subtotal = cartSubtotal(view);
  const wa = menu.whatsappNumber.replace(/\D/g, "");

  function add(line: LineInput) {
    dispatch({ type: "add", line });
    setSelected(null);
  }

  return (
    <div className="cdc-store">
      <header className="cdc-hero">
        <img className="cdc-logo" src={LOGO} alt="Cantinho do Café Belém" width={132} height={132} />
        <div>
          <h1 className="cdc-brand">Cantinho do Café <span>Belém</span></h1>
          <p className="cdc-slogan">Sabor, acolhimento e raízes paraenses.</p>
        </div>
      </header>

      <nav className="cdc-chips" aria-label="Categorias">
        {categories.map((c) => (
          <a key={c.id} href={`#cat-${c.slug}`}>{c.name}</a>
        ))}
      </nav>

      <main>
        {categories.map((c) => {
          const items = productsOf(c.id);
          if (items.length === 0) return null;
          return (
            <section key={c.id} id={`cat-${c.slug}`} className="cdc-section" aria-labelledby={`h-${c.slug}`}>
              <h2 id={`h-${c.slug}`}>{c.name}</h2>
              <BeanDivider />
              <ul className="cdc-grid">
                {items.map((p) => (
                  <li key={p.id}>
                    <button type="button" className="cdc-product" onClick={() => setSelected(p)}>
                      <div className="cdc-thumb"><ProductImage src={p.imageUrl} name={p.name} /></div>
                      <div className="cdc-info">
                        <h3>{p.name}</h3>
                        {p.description && <p>{p.description}</p>}
                        <div className="cdc-price-row">
                          <strong>{formatBRL(p.priceCents)}</strong>
                          <span className="cdc-add" aria-hidden="true">Adicionar +</span>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>

      <footer className="cdc-footer">
        <p>Instagram <a href="https://instagram.com/cantinhodocafebelem" target="_blank" rel="noopener noreferrer">@CANTINHODOCAFEBELEM</a></p>
        <p>WhatsApp <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">(91) 98922-6216</a></p>
      </footer>

      {count > 0 && !cartOpen && (
        <button type="button" className="cdc-cartbar" onClick={() => setCartOpen(true)}>
          <span className="cdc-cartbar-count">{count}</span>
          <span>Ver carrinho</span>
          <strong>{formatBRL(subtotal)}</strong>
        </button>
      )}

      {selected && (
        <ProductModal
          product={selected}
          category={categories.find((c) => c.id === selected.categoryId)!}
          catalog={catalog}
          onAdd={add}
          onClose={() => setSelected(null)}
        />
      )}

      {cartOpen && (
        <CartSheet
          view={view}
          dispatch={dispatch}
          onClose={() => setCartOpen(false)}
          onCheckout={() => {
            setCartOpen(false);
            onCheckout();
          }}
        />
      )}
    </div>
  );
}
