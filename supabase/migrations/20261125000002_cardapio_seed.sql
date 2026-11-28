-- GERADO por scripts/generate-seed.mjs a partir de scripts/menu-data.json. Não edite à mão.
-- Idempotente: pode ser executado mais de uma vez sem duplicar nada.

insert into public.menu_categories (slug, name, sort_order) values ('paes', 'Pães', 10)
  on conflict (slug) do nothing;
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com margarina', null, 300, null, 10
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com margarina');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com queijo', null, 700, null, 20
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com queijo');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com presunto', null, 600, null, 30
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com presunto');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Misto', null, 900, '/cardapio/img/paes-misto.jpg', 40
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Misto');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com ovo', null, 600, '/cardapio/img/paes-com-ovo.jpg', 50
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com ovo');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Misto com ovo', null, 1200, null, 60
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Misto com ovo');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com calabresa', null, 900, null, 70
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com queijo e calabresa', null, 1200, null, 80
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com queijo e calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com ovo e calabresa', null, 1100, null, 90
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com ovo e calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Misto com calabresa', null, 1400, null, 100
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Misto com calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Calabresa com vinagrete', null, 1300, null, 110
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Calabresa com vinagrete');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Completão', 'Queijo, presunto, ovo, carne de hambúrguer e cebola.', 1600, '/cardapio/img/paes-completao.jpg', 120
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Completão');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Completão com calabresa', 'Calabresa, queijo, presunto, ovo, carne de hambúrguer e cebola.', 2100, null, 130
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Completão com calabresa');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Manteiga', 100, 10
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Manteiga');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Queijo', 400, 20
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Queijo');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Presunto', 300, 30
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Presunto');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Ovo', 300, 40
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Ovo');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Calabresa', 500, 50
  from public.menu_categories c where c.slug = 'paes'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Calabresa');

insert into public.menu_categories (slug, name, sort_order) values ('tapiocas-salgadas', 'Tapiocas salgadas', 20)
  on conflict (slug) do nothing;
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com margarina', null, 500, null, 10
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com margarina');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com queijo', null, 900, null, 20
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com queijo');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com presunto', null, 800, null, 30
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com presunto');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Mixta', null, 1200, '/cardapio/img/tapioca-salgada-mixta.jpg', 40
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Mixta');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com ovo', null, 800, '/cardapio/img/tapioca-salgada-com-ovo.jpg', 50
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com ovo');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Mixta com ovo', null, 1600, null, 60
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Mixta com ovo');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com calabresa', null, 1000, null, 70
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com queijo e calabresa', null, 1400, null, 80
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com queijo e calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com ovo e calabresa', null, 1300, null, 90
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com ovo e calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Mixta com calabresa', null, 1700, null, 100
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Mixta com calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Calabresa com vinagrete', null, 1400, null, 110
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Calabresa com vinagrete');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Queijo e coco', null, 1300, null, 120
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Queijo e coco');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Completona', 'Queijo, presunto, ovo, carne de hambúrguer e cebola.', 2000, null, 130
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Completona');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Manteiga', 100, 10
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Manteiga');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Queijo', 400, 20
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Queijo');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Presunto', 300, 30
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Presunto');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Ovo', 300, 40
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Ovo');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Calabresa', 500, 50
  from public.menu_categories c where c.slug = 'tapiocas-salgadas'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Calabresa');

insert into public.menu_categories (slug, name, sort_order) values ('tapiocas-doces', 'Tapiocas doces', 30)
  on conflict (slug) do nothing;
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Molhada com coco ralado', null, 1000, null, 10
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Molhada com coco ralado');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Molhada + leite condensado', null, 1300, null, 20
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Molhada + leite condensado');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Molhada', null, 800, null, 30
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Molhada');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com leite condensado', null, 900, null, 40
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com leite condensado');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com leite condensado e granola', null, 1300, null, 50
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com leite condensado e granola');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com leite condensado e morango', null, 1400, null, 60
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com leite condensado e morango');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com Nutella', null, 1200, null, 70
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com Nutella');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com Nutella e granola', null, 1500, null, 80
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com Nutella e granola');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com Nutella e morango', null, 1600, '/cardapio/img/tapioca-doce-nutella-morango.jpg', 90
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com Nutella e morango');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com Nutella, granola e morango', null, 2000, null, 100
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com Nutella, granola e morango');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com leite condensado, granola e morango', null, 1800, null, 110
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com leite condensado, granola e morango');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Leite de coco', 300, 10
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Leite de coco');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Coco ralado', 300, 20
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Coco ralado');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Leite condensado', 300, 30
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Leite condensado');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Nutella', 600, 40
  from public.menu_categories c where c.slug = 'tapiocas-doces'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Nutella');

insert into public.menu_categories (slug, name, sort_order) values ('cuscuz', 'Cuscuz', 40)
  on conflict (slug) do nothing;
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com leite de coco', null, 900, null, 10
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com leite de coco');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com ovo', null, 800, '/cardapio/img/cuscuz-com-ovo.jpg', 20
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com ovo');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com queijo', null, 800, null, 30
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com queijo');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com ovo e queijo', null, 1200, null, 40
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com ovo e queijo');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com calabresa', null, 1100, null, 50
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com ovo e calabresa', null, 1400, null, 60
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com ovo e calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com queijo e calabresa', null, 1400, null, 70
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com queijo e calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com ovo, queijo e calabresa', null, 1700, null, 80
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com ovo, queijo e calabresa');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Com calabresa e vinagrete', null, 1600, null, 90
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Com calabresa e vinagrete');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Completão', 'Queijo, presunto, ovo, carne de hambúrguer e cebola.', 1900, null, 100
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Completão');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Completão com calabresa', 'Calabresa, queijo, presunto, ovo, carne de hambúrguer e cebola.', 2200, null, 110
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Completão com calabresa');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Manteiga', 100, 10
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Manteiga');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Queijo', 400, 20
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Queijo');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Presunto', 300, 30
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Presunto');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Ovo', 300, 40
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Ovo');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Calabresa', 500, 50
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Calabresa');
insert into public.menu_addons (category_id, name, price_cents, sort_order)
  select c.id, 'Coco', 400, 60
  from public.menu_categories c where c.slug = 'cuscuz'
  and not exists (select 1 from public.menu_addons x where x.category_id = c.id and x.name = 'Coco');

insert into public.menu_categories (slug, name, sort_order) values ('bebidas', 'Bebidas', 50)
  on conflict (slug) do nothing;
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Café tradicional', null, 400, null, 10
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Café tradicional');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Café com leite', null, 400, '/cardapio/img/bebida-cafe-com-leite.jpg', 20
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Café com leite');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Cappuccino', null, 800, null, 30
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Cappuccino');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Chocotino', null, 1200, '/cardapio/img/bebida-chocotino.jpg', 40
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Chocotino');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Nescau', null, 600, null, 50
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Nescau');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Suco natural', null, 800, null, 60
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Suco natural');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Vitamina 230 ml', null, 800, null, 70
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Vitamina 230 ml');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Vitamina 330 ml', null, 1000, null, 80
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Vitamina 330 ml');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Água 500 ml', null, 300, null, 90
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Água 500 ml');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Água 1,5 L', null, 600, null, 100
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Água 1,5 L');
insert into public.menu_products (category_id, name, description, price_cents, image_url, sort_order)
  select c.id, 'Refrigerantes', null, 600, null, 110
  from public.menu_categories c where c.slug = 'bebidas'
  and not exists (select 1 from public.menu_products x where x.category_id = c.id and x.name = 'Refrigerantes');
