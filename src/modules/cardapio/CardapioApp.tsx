import { useEffect, useMemo, useReducer, useState } from "react";
import "./styles/cardapio.css";
import { supabaseApi } from "./lib/api";
import type { CardapioApi } from "./lib/api";
import { cartReducer, loadStoredCart, storeCart, viewCart } from "./lib/cart";
import { orderLabel } from "./lib/whatsapp";
import { toCatalog } from "./types";
import type { MenuData, OrderSnapshot } from "./types";
import { Checkout } from "./components/Checkout";
import { OrderSuccess } from "./components/OrderSuccess";
import { Storefront } from "./components/Storefront";

const ORDER_KEY = "cdc-last-order-v1";

function loadLastOrder(): OrderSnapshot | null {
  try {
    const raw = sessionStorage.getItem(ORDER_KEY);
    return raw ? (JSON.parse(raw) as OrderSnapshot) : null;
  } catch {
    return null;
  }
}

/**
 * Loja do cliente. Monte esta tela na rota do cardápio (ex.: /cardapio) do projeto.
 * `api` só precisa ser passado em testes; por padrão usa o Supabase.
 */
export default function CardapioApp({ api = supabaseApi }: { api?: CardapioApi }) {
  const [menu, setMenu] = useState<MenuData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lines, dispatch] = useReducer(cartReducer, [], loadStoredCart);
  const [step, setStep] = useState<"menu" | "checkout" | "done">("menu");
  const [order, setOrder] = useState<OrderSnapshot | null>(() => loadLastOrder());
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .loadMenu()
      .then((m) => alive && setMenu(m))
      .catch((e: Error) => alive && setLoadError(e.message));
    return () => {
      alive = false;
    };
  }, [api]);

  useEffect(() => storeCart(lines), [lines]);

  const catalog = useMemo(() => (menu ? toCatalog(menu) : null), [menu]);
  const view = useMemo(() => (catalog ? viewCart(lines, catalog) : []), [lines, catalog]);

  // Se o carrinho esvaziar durante o checkout, volta ao cardápio.
  useEffect(() => {
    if (step === "checkout" && lines.length === 0) setStep("menu");
  }, [step, lines.length]);

  if (loadError) {
    return (
      <div className="cdc cdc-center">
        <p className="cdc-error">{loadError}</p>
        <button className="cdc-btn cdc-btn-gold" onClick={() => location.reload()}>Tentar de novo</button>
      </div>
    );
  }
  if (!menu) return <div className="cdc cdc-center"><p className="cdc-loading">Preparando o cardápio…</p></div>;

  return (
    <div className="cdc">
      {step === "menu" && (
        <>
          {order && (
            <button type="button" className="cdc-resume" onClick={() => setStep("done")}>
              Seu pedido {orderLabel(order.number)} foi anotado, mas pode não ter sido enviado. Toque para abrir o WhatsApp.
            </button>
          )}
          <Storefront menu={menu} lines={lines} dispatch={dispatch} onCheckout={() => setStep("checkout")} />
        </>
      )}
      {step === "checkout" && (
        <Checkout
          menu={menu}
          lines={lines}
          view={view}
          api={api}
          onBack={() => setStep("menu")}
          onSaved={(o, wasOpened) => {
            setOrder(o);
            setOpened(wasOpened);
            try {
              sessionStorage.setItem(ORDER_KEY, JSON.stringify(o));
            } catch {
              /* ignora */
            }
            dispatch({ type: "clear" }); // o pedido já está salvo no servidor
            setStep("done");
            window.scrollTo({ top: 0 });
          }}
        />
      )}
      {step === "done" && order && (
        <OrderSuccess
          order={order}
          opened={opened}
          api={api}
          onNewOrder={() => {
            setOrder(null);
            try {
              sessionStorage.removeItem(ORDER_KEY);
            } catch {
              /* ignora */
            }
            setStep("menu");
          }}
        />
      )}
    </div>
  );
}
