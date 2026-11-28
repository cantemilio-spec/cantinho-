import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { formatBRL } from "../lib/format";
import { formatPhone } from "../lib/pricing";
import { orderLabel } from "../lib/whatsapp";
import { ORDER_STATUS_LABEL } from "../types";
import type { OrderStatus } from "../types";
import { errMsg, fmtDateTime, unwrap, unwrapChanged, useLoad } from "./hooks";
import type { Row } from "./hooks";

const ORDER_SELECT = "*, order_items(*, order_item_addons(*), order_item_options(*))";
const ACTIVE: OrderStatus[] = ["novo", "em_preparo", "saiu_para_entrega", "pronto_para_retirada"];

type Filter = "ativos" | "encerrados" | "todos";

export function OrdersTab() {
  const [filter, setFilter] = useState<Filter>("ativos");
  const [day, setDay] = useState(""); // AAAA-MM-DD (opcional): consulta pedidos anteriores
  const [msg, setMsg] = useState<string | null>(null);

  const { data, error, loading, reload } = useLoad<Row[]>(
    async () => {
      let q = supabase.from("orders").select(ORDER_SELECT);
      if (day) q = q.gte("created_at", `${day}T00:00:00-03:00`).lte("created_at", `${day}T23:59:59-03:00`);
      return unwrap(await q.order("created_at", { ascending: false }).limit(200));
    },
    [day],
  );

  // Atualiza sozinho a cada 30 s enquanto a aba está aberta.
  useEffect(() => {
    const t = setInterval(() => void reload(), 30000);
    return () => clearInterval(t);
  }, [reload]);

  async function setStatus(id: string, status: string) {
    try {
      unwrapChanged(await supabase.from("orders").update({ status }).eq("id", id).select());
      setMsg(null);
      await reload();
    } catch (e) {
      setMsg(errMsg(e));
    }
  }

  const orders = (data ?? []).filter((o) =>
    filter === "todos" ? true : filter === "ativos" ? ACTIVE.includes(o.status) : !ACTIVE.includes(o.status),
  );

  return (
    <div>
      <div className="cdc-toolbar">
        <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} aria-label="Filtro">
          <option value="ativos">Em andamento</option>
          <option value="encerrados">Entregues e cancelados</option>
          <option value="todos">Todos</option>
        </select>
        <label>Dia <input type="date" value={day} onChange={(e) => setDay(e.target.value)} aria-label="Filtrar por dia" /></label>
        {day && <button className="cdc-link-btn" onClick={() => setDay("")}>Limpar dia</button>}
        <button className="cdc-btn cdc-btn-ghost cdc-btn-small" onClick={() => void reload()}>Atualizar</button>
        {loading && <span className="cdc-hint">Carregando…</span>}
      </div>
      {(error || msg) && <p className="cdc-error">{error ?? msg}</p>}
      {orders.length === 0 && !loading && <p className="cdc-empty">Nenhum pedido por aqui.</p>}

      {orders.map((o) => {
        const statuses = (Object.keys(ORDER_STATUS_LABEL) as OrderStatus[]).filter((s) =>
          o.fulfillment === "entrega" ? s !== "pronto_para_retirada" : s !== "saiu_para_entrega",
        );
        return (
          <article className="cdc-order" key={o.id}>
            <div className="cdc-order-head">
              <h3>Pedido {orderLabel(o.number)}</h3>
              <span className={`cdc-pill s-${o.status}`}>{ORDER_STATUS_LABEL[o.status as OrderStatus]}</span>
              <small>{fmtDateTime(o.created_at)}</small>
            </div>
            <p>
              <strong>{o.customer_name}</strong> ·{" "}
              <a href={`https://wa.me/55${o.customer_phone}`} target="_blank" rel="noopener noreferrer">{formatPhone(o.customer_phone)}</a>
            </p>
            <p className="cdc-cart-sub">
              {o.fulfillment === "retirada"
                ? "Retirada no estabelecimento"
                : `${o.street}, ${o.house_number} — ${o.neighborhood}${o.complement ? " — " + o.complement : ""}`}
            </p>
            <ul>
              {(o.order_items ?? []).map((it: Row) => (
                <li key={it.id}>
                  {it.quantity}x {it.category_name} — {it.product_name} · {formatBRL(it.unit_price_cents * it.quantity)}
                  {(it.order_item_options ?? []).map((op: Row) => <div className="cdc-cart-sub" key={op.id}>{op.group_name}: {op.option_name}</div>)}
                  {(it.order_item_addons ?? []).map((a: Row) => (
                    <div className="cdc-cart-sub" key={a.id}>+ {a.quantity * it.quantity}x {a.name} · {formatBRL(a.unit_price_cents * a.quantity * it.quantity)}</div>
                  ))}
                  {it.notes && <div className="cdc-cart-sub">Obs.: {it.notes}</div>}
                </li>
              ))}
            </ul>
            {o.notes && <p className="cdc-cart-sub">Observações: {o.notes}</p>}
            <p>
              Subtotal {formatBRL(o.subtotal_cents)} · Entrega {o.fulfillment === "retirada" ? "—" : o.delivery_fee_cents === null ? "a combinar" : formatBRL(o.delivery_fee_cents)} ·{" "}
              <strong>Total {formatBRL(o.total_cents)}</strong>
            </p>
            <p className="cdc-cart-sub">
              {o.whatsapp_opened_at
                ? `O cliente abriu o WhatsApp às ${fmtDateTime(o.whatsapp_opened_at)}.`
                : "O cliente ainda não abriu o WhatsApp: este pedido pode não ter chegado na conversa."}
            </p>
            <div className="cdc-toolbar">
              <select value={o.status} aria-label="Status do pedido" onChange={(e) => void setStatus(o.id, e.target.value)}>
                {statuses.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
              </select>
            </div>
          </article>
        );
      })}
    </div>
  );
}
