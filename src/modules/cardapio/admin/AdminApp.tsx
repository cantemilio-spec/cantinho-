import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import "../styles/cardapio.css";
import { supabase } from "../lib/supabase";
import { errMsg } from "./hooks";
import { CategoriesTab } from "./CategoriesTab";
import { DeliveryTab } from "./DeliveryTab";
import { OrdersTab } from "./OrdersTab";
import { ProductsTab } from "./ProductsTab";

const TABS = [
  { id: "pedidos", label: "Pedidos", el: <OrdersTab /> },
  { id: "produtos", label: "Produtos", el: <ProductsTab /> },
  { id: "categorias", label: "Categorias e adicionais", el: <CategoriesTab /> },
  { id: "entrega", label: "Taxas de entrega", el: <DeliveryTab /> },
] as const;

type Auth = "loading" | "out" | "denied" | "admin";

/**
 * Painel do proprietário. Monte na rota /admin do projeto.
 * Acesso: login do Supabase Auth + linha em public.admin_users. A segurança real está nas políticas RLS;
 * esta tela só esconde o que o banco já recusaria.
 */
export default function AdminApp() {
  const [auth, setAuth] = useState<Auth>("loading");
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("pedidos");

  async function resolve() {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return setAuth("out");
    const r = await supabase.from("admin_users").select("user_id").eq("user_id", uid).maybeSingle();
    setAuth(r.data ? "admin" : "denied");
  }

  useEffect(() => {
    void resolve();
    const { data } = supabase.auth.onAuthStateChange(() => void resolve());
    return () => data.subscription.unsubscribe();
  }, []);

  if (auth === "loading") return <div className="cdc cdc-center"><p className="cdc-loading">Carregando…</p></div>;
  if (auth === "out") return <Login />;
  if (auth === "denied") {
    return (
      <div className="cdc cdc-center">
        <p className="cdc-error">Este usuário não tem permissão de administrador.</p>
        <button className="cdc-btn cdc-btn-ghost" onClick={() => void supabase.auth.signOut()}>Sair</button>
      </div>
    );
  }

  return (
    <div className="cdc cdc-admin">
      <div className="cdc-admin-bar">
        <img src="/cardapio/logo.png" alt="" />
        <strong>Painel — Cantinho do Café Belém</strong>
        <button className="cdc-btn cdc-btn-ghost cdc-btn-small" onClick={() => void supabase.auth.signOut()}>Sair</button>
      </div>
      <nav className="cdc-tabs" aria-label="Seções">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </nav>
      <div className="cdc-admin-main">{TABS.find((t) => t.id === tab)!.el}</div>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (ex) {
      setErr(/invalid/i.test(errMsg(ex)) ? "E-mail ou senha incorretos." : errMsg(ex));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cdc cdc-admin">
      <form className="cdc-card cdc-login" onSubmit={submit}>
        <img src="/cardapio/logo.png" alt="Cantinho do Café Belém" />
        <h1>Área do proprietário</h1>
        {err && <p className="cdc-error" role="alert">{err}</p>}
        <label className="cdc-field"><span className="cdc-label">E-mail</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="cdc-field"><span className="cdc-label">Senha</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button className="cdc-btn cdc-btn-gold cdc-block" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
    </div>
  );
}
