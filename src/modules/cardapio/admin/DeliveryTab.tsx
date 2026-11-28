import { useState } from "react";
import { supabase } from "../lib/supabase";
import { parseBRLToCents } from "../lib/format";
import { errMsg, unwrap, unwrapChanged, useLoad } from "./hooks";
import type { Row } from "./hooks";

export function DeliveryTab() {
  const [msg, setMsg] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [fee, setFee] = useState("");
  const { data, error, reload } = useLoad<Row[]>(async () =>
    unwrap(await supabase.from("delivery_zones").select("*").order("neighborhood")),
  );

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
  const active = data.filter((z) => z.active).length;

  return (
    <div>
      {(error || msg) && <p className="cdc-error">{error ?? msg}</p>}
      <p className="cdc-note">
        {active === 0
          ? "Nenhum bairro ativo: o cliente informa o bairro livremente e a taxa aparece como “A definir” (você combina pelo WhatsApp)."
          : "Com bairros ativos, o cliente escolhe o bairro numa lista e a taxa é somada automaticamente. Só bairros desta lista são atendidos."}
      </p>
      <div className="cdc-table-wrap">
        <table className="cdc-table">
          <thead><tr><th>Bairro</th><th>Taxa (R$)</th><th>Ativo</th><th></th></tr></thead>
          <tbody>
            {data.map((z) => (
              <tr key={z.id} className={z.active ? "" : "off"}>
                <td>
                  <input key={z.neighborhood} defaultValue={z.neighborhood} aria-label={`Bairro ${z.neighborhood}`}
                    onBlur={(e) => e.target.value.trim() && e.target.value !== z.neighborhood &&
                      void run(async () => unwrapChanged(await supabase.from("delivery_zones").update({ neighborhood: e.target.value.trim() }).eq("id", z.id).select()))} />
                </td>
                <td>
                  <input className="cdc-money" inputMode="decimal" key={z.fee_cents} aria-label={`Taxa de ${z.neighborhood}`}
                    defaultValue={(z.fee_cents / 100).toFixed(2).replace(".", ",")}
                    onBlur={(e) => {
                      const c = parseBRLToCents(e.target.value);
                      if (c === null) return setMsg("Taxa inválida. Use o formato 5,00.");
                      if (c !== z.fee_cents) void run(async () => unwrapChanged(await supabase.from("delivery_zones").update({ fee_cents: c }).eq("id", z.id).select()));
                    }} />
                </td>
                <td>
                  <input type="checkbox" checked={z.active} aria-label={`Ativar ${z.neighborhood}`}
                    onChange={(e) => void run(async () => unwrapChanged(await supabase.from("delivery_zones").update({ active: e.target.checked }).eq("id", z.id).select()))} />
                </td>
                <td className="cdc-actions">
                  <button className="cdc-btn cdc-btn-danger cdc-btn-small"
                    onClick={() => confirm(`Remover o bairro "${z.neighborhood}"?`) &&
                      void run(async () => unwrapChanged(await supabase.from("delivery_zones").delete().eq("id", z.id).select()))}>
                    Remover
                  </button>
                </td>
              </tr>
            ))}
            {data.length === 0 && <tr><td colSpan={4}>Nenhum bairro cadastrado.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="cdc-toolbar">
        <input aria-label="Novo bairro" placeholder="Nome do bairro" value={name} onChange={(e) => setName(e.target.value)} style={{ maxWidth: 240 }} />
        <input aria-label="Taxa do novo bairro" placeholder="5,00" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} style={{ maxWidth: 110 }} />
        <button className="cdc-btn cdc-btn-gold cdc-btn-small"
          onClick={() => {
            const cents = parseBRLToCents(fee);
            if (!name.trim() || cents === null) return setMsg("Informe o bairro e a taxa (ex.: 5,00).");
            void run(async () => {
              unwrapChanged(await supabase.from("delivery_zones").insert({ neighborhood: name.trim(), fee_cents: cents }).select());
              setName(""); setFee("");
            });
          }}>
          Adicionar bairro
        </button>
      </div>
    </div>
  );
}
