-- =====================================================================
-- Cantinho do Café Belém — cardápio e pedidos pelo WhatsApp (SEM pagamento)
-- Migração 1/2: tabelas, RLS, storage e função transacional de pedido.
-- (A migração 2 carrega os 59 produtos e 20 adicionais.)
--
-- Segurança em resumo:
--  * Cliente anônimo só LÊ o cardápio ativo. Não lê, não cria e não altera pedidos.
--  * Pedidos só são criados pela Edge Function `create-order` (service role), que
--    recalcula todos os preços no servidor.
--  * Painel admin: usuário precisa estar em public.admin_users.
-- =====================================================================

-- ---------- utilitários ----------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- administradores ------------------------------------------
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- cardápio -------------------------------------------------
create table if not exists public.menu_categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null check (length(trim(name)) > 0),
  sort_order integer not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_products (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.menu_categories(id) on delete restrict,
  name        text not null check (length(trim(name)) > 0),
  description text,
  price_cents integer not null check (price_cents >= 0),
  image_url   text,
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists menu_products_category_idx on public.menu_products(category_id);

-- Adicionais pertencem à CATEGORIA: é isso que impede misturar adicionais entre categorias.
create table if not exists public.menu_addons (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.menu_categories(id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  price_cents integer not null check (price_cents >= 0),
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists menu_addons_category_idx on public.menu_addons(category_id);

-- Opções escolhidas pelo cliente sem custo (ex.: sabor do suco). Nenhuma é cadastrada
-- por padrão: o administrador configura. Se um produto tiver opções, escolher uma é obrigatório.
create table if not exists public.menu_product_options (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.menu_products(id) on delete cascade,
  group_name text not null check (length(trim(group_name)) > 0),
  name       text not null check (length(trim(name)) > 0),
  active     boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists menu_product_options_product_idx on public.menu_product_options(product_id);

-- ---------- entrega e configuração -----------------------------------
create table if not exists public.delivery_zones (
  id           uuid primary key default gen_random_uuid(),
  neighborhood text not null unique check (length(trim(neighborhood)) > 0),
  fee_cents    integer not null check (fee_cents >= 0),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Uma única linha: o WhatsApp que recebe os pedidos (alterável pelo SQL Editor).
create table if not exists public.store_settings (
  id              boolean primary key default true check (id),
  whatsapp_number text not null default '5591989226216',
  updated_at      timestamptz not null default now()
);

-- ---------- pedidos --------------------------------------------------
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  number        bigint generated always as identity (start with 1),
  status        text not null default 'novo'
                check (status in ('novo','em_preparo','saiu_para_entrega',
                                  'pronto_para_retirada','entregue','cancelado')),
  customer_name  text not null,
  customer_phone text not null,
  fulfillment    text not null check (fulfillment in ('entrega','retirada')),
  street         text not null default '',
  house_number   text not null default '',
  neighborhood   text not null default '',
  complement     text not null default '',   -- complemento ou ponto de referência
  delivery_zone_id uuid references public.delivery_zones(id) on delete set null,
  notes          text not null default '',
  subtotal_cents     integer not null check (subtotal_cents >= 0),
  delivery_fee_cents integer check (delivery_fee_cents is null or delivery_fee_cents >= 0), -- null = "a combinar"
  total_cents        integer not null check (total_cents >= 0),
  whatsapp_opened_at timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders(created_at desc);
create index if not exists orders_status_idx  on public.orders(status);

create table if not exists public.order_items (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders(id) on delete cascade,
  product_id       uuid references public.menu_products(id) on delete set null,
  product_name     text not null,   -- cópia: o histórico não muda se o cardápio mudar
  category_name    text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity         integer not null check (quantity > 0),
  notes            text not null default '',
  line_total_cents integer not null check (line_total_cents >= 0)
);
create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.order_item_addons (
  id               uuid primary key default gen_random_uuid(),
  order_item_id    uuid not null references public.order_items(id) on delete cascade,
  addon_id         uuid references public.menu_addons(id) on delete set null,
  name             text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity         integer not null check (quantity > 0)  -- por unidade do produto
);
create index if not exists order_item_addons_item_idx on public.order_item_addons(order_item_id);

create table if not exists public.order_item_options (
  id            uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  group_name    text not null,
  option_name   text not null
);
create index if not exists order_item_options_item_idx on public.order_item_options(order_item_id);

-- ---------- triggers updated_at --------------------------------------
do $$
declare t text;
begin
  foreach t in array array['menu_categories','menu_products','menu_addons','delivery_zones','store_settings','orders']
  loop
    execute format('drop trigger if exists trg_%1$s_updated on public.%1$I', t);
    execute format('create trigger trg_%1$s_updated before update on public.%1$I
                    for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------- dados iniciais de configuração ---------------------------
insert into public.store_settings (id) values (true) on conflict (id) do nothing;
-- ---------- RLS ------------------------------------------------------
alter table public.admin_users          enable row level security;
alter table public.menu_categories      enable row level security;
alter table public.menu_products        enable row level security;
alter table public.menu_addons          enable row level security;
alter table public.menu_product_options enable row level security;
alter table public.delivery_zones       enable row level security;
alter table public.store_settings       enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_item_addons    enable row level security;
alter table public.order_item_options   enable row level security;

-- admin_users: cada um só enxerga a própria linha; inclusão é feita manualmente no SQL Editor.
drop policy if exists admin_users_self on public.admin_users;
create policy admin_users_self on public.admin_users
  for select to authenticated using (user_id = auth.uid());

-- Leitura pública SOMENTE do que está ativo.
drop policy if exists public_read on public.menu_categories;
create policy public_read on public.menu_categories for select to anon, authenticated using (active);
drop policy if exists public_read on public.menu_products;
create policy public_read on public.menu_products for select to anon, authenticated using (active);
drop policy if exists public_read on public.menu_addons;
create policy public_read on public.menu_addons for select to anon, authenticated using (active);
drop policy if exists public_read on public.menu_product_options;
create policy public_read on public.menu_product_options for select to anon, authenticated using (active);
drop policy if exists public_read on public.delivery_zones;
create policy public_read on public.delivery_zones for select to anon, authenticated using (active);
drop policy if exists public_read on public.store_settings;
create policy public_read on public.store_settings for select to anon, authenticated using (true);  -- só contém o número público do WhatsApp

-- Administrador: tudo nas tabelas de configuração.
do $$
declare t text;
begin
  foreach t in array array['menu_categories','menu_products','menu_addons','menu_product_options',
                           'delivery_zones','store_settings']
  loop
    execute format('drop policy if exists admin_all on public.%I', t);
    execute format('create policy admin_all on public.%I for all to authenticated
                    using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Pedidos: anônimo NÃO tem nenhuma política (= nenhum acesso). Administrador lê e atualiza.
drop policy if exists admin_read on public.orders;
create policy admin_read on public.orders for select to authenticated using (public.is_admin());
drop policy if exists admin_update on public.orders;
create policy admin_update on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists admin_read on public.order_items;
create policy admin_read on public.order_items for select to authenticated using (public.is_admin());
drop policy if exists admin_read on public.order_item_addons;
create policy admin_read on public.order_item_addons for select to authenticated using (public.is_admin());
drop policy if exists admin_read on public.order_item_options;
create policy admin_read on public.order_item_options for select to authenticated using (public.is_admin());

-- Defesa extra: privilégios de tabela. RLS já bloqueia, mas assim nem chega lá.
revoke all on public.orders, public.order_items, public.order_item_addons, public.order_item_options from anon;

-- ---------- criação atômica de pedido --------------------------------
-- Chamada SOMENTE pela Edge Function (service role), com valores já recalculados no servidor.
create or replace function public.create_order_atomic(p_order jsonb, p_items jsonb)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_number bigint;
  v_item_id uuid;
  it jsonb;
  ad jsonb;
  op jsonb;
begin
  insert into public.orders (
    customer_name, customer_phone, fulfillment, street, house_number, neighborhood,
    complement, delivery_zone_id, notes,
    subtotal_cents, delivery_fee_cents, total_cents
  ) values (
    p_order->>'customer_name', p_order->>'customer_phone', p_order->>'fulfillment',
    coalesce(p_order->>'street',''), coalesce(p_order->>'house_number',''),
    coalesce(p_order->>'neighborhood',''), coalesce(p_order->>'complement',''),
    (p_order->>'delivery_zone_id')::uuid,
    coalesce(p_order->>'notes',''),
    (p_order->>'subtotal_cents')::integer, (p_order->>'delivery_fee_cents')::integer,
    (p_order->>'total_cents')::integer
  ) returning id, number into v_id, v_number;

  for it in select * from jsonb_array_elements(p_items) loop
    insert into public.order_items (
      order_id, product_id, product_name, category_name, unit_price_cents,
      quantity, notes, line_total_cents
    ) values (
      v_id, (it->>'product_id')::uuid, it->>'product_name', it->>'category_name',
      (it->>'unit_price_cents')::integer, (it->>'quantity')::integer,
      coalesce(it->>'notes',''), (it->>'line_total_cents')::integer
    ) returning id into v_item_id;

    for ad in select * from jsonb_array_elements(coalesce(it->'addons','[]'::jsonb)) loop
      insert into public.order_item_addons (order_item_id, addon_id, name, unit_price_cents, quantity)
      values (v_item_id, (ad->>'addon_id')::uuid, ad->>'name',
              (ad->>'unit_price_cents')::integer, (ad->>'quantity')::integer);
    end loop;

    for op in select * from jsonb_array_elements(coalesce(it->'options','[]'::jsonb)) loop
      insert into public.order_item_options (order_item_id, group_name, option_name)
      values (v_item_id, op->>'group', op->>'name');
    end loop;
  end loop;

  return jsonb_build_object('id', v_id, 'number', v_number);
end $$;
revoke all on function public.create_order_atomic(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_order_atomic(jsonb, jsonb) to service_role;

-- O cliente só registra que ABRIU o WhatsApp (não que enviou). O id do pedido é um UUID
-- imprevisível, devolvido apenas a quem criou o pedido.
create or replace function public.mark_whatsapp_opened(p_order_id uuid)
returns void
language sql security definer
set search_path = public
as $$
  update public.orders set whatsapp_opened_at = now()
  where id = p_order_id and whatsapp_opened_at is null;
$$;
revoke all on function public.mark_whatsapp_opened(uuid) from public;
grant execute on function public.mark_whatsapp_opened(uuid) to anon, authenticated;

-- ---------- storage de fotos -----------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists product_images_admin_insert on storage.objects;
create policy product_images_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists product_images_admin_update on storage.objects;
create policy product_images_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists product_images_admin_delete on storage.objects;
create policy product_images_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
