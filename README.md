# Cardápio — Cantinho do Café Belém (pedido pelo WhatsApp)

Cardápio digital, carrinho e checkout que **salva o pedido e abre o WhatsApp do restaurante com a mensagem pronta**.
O cliente só toca em "enviar". Painel simples para o dono.
Stack do projeto: **React + Vite + TypeScript + Supabase (PostgreSQL) + Cloudflare Pages**. Nenhuma dependência nova.

## O que NÃO existe de propósito

Sem pagamento de qualquer tipo (nada de Pix integrado, cartão, AbacatePay, Asaas). O pagamento é combinado
com o restaurante na conversa. Sem cadastro/login de cliente. Sem API paga do WhatsApp (só link `wa.me`).
Sem aplicativo para instalar. Sem controle de horário de funcionamento, relatório de vendas ou configurações extras.

## Fluxo do cliente

1. Escolhe produtos, quantidades, adicionais da categoria e observação por item.
2. Carrinho com total (preço sempre vindo do cardápio atual).
3. Preenche nome, telefone, endereço, número, bairro, "complemento ou ponto de referência" e observações,
   e escolhe **Entrega** ou **Retirar no local**.
4. **Finalizar pedido pelo WhatsApp**: o pedido é salvo, recebe o número (#001, #002…) e abre
   `wa.me/5591989226216` com a mensagem no formato combinado:

```
NOVO PEDIDO - CANTINHO DO CAFÉ

Pedido: #001

Cliente: João

ITENS:
1x Pães — Completão - R$ 16,00
2x Bebidas — Café tradicional - R$ 4,00 cada

Subtotal: R$ 24,00
Entrega: R$ 5,00
TOTAL: R$ 29,00

ENTREGA:
Rua Exemplo, 123
Bairro: Centro

Observações: Sem açúcar.
```

Adicionais aparecem logo abaixo do item (`+ Queijo`). Sem taxa cadastrada para o bairro, aparece
"Entrega: a combinar". Na retirada não há endereço nem taxa. Se o navegador bloquear a abertura, a tela de
confirmação tem o botão "Abrir WhatsApp e enviar o pedido" e um botão para copiar a mensagem.
Até o cliente tocar em enviar no WhatsApp, o restaurante **não** recebeu nada na conversa; a tela diz isso.

## Painel do dono (4 abas)

- **Pedidos**: lista, filtro por andamento, consulta por dia (pedidos anteriores), troca de status, atualiza a cada 30 s.
  Mostra se o cliente chegou a abrir o WhatsApp (pedido salvo mas mensagem possivelmente não enviada).
- **Produtos**: criar, editar, remover, mudar preço, ativar/desativar, foto.
- **Categorias e adicionais**: categorias e adicionais de cada categoria.
- **Taxas de entrega**: taxa por bairro.

## O que vem aqui

```
public/cardapio/                 logotipo e 9 fotos recortadas do PDF
scripts/menu-data.json           FONTE ÚNICA do cardápio (59 produtos, 20 adicionais, preços em centavos)
scripts/generate-seed.mjs        gera o SQL de carga a partir do JSON
scripts/run-tests.mjs            roda os testes (usa o esbuild que já vem com o Vite)
src/modules/cardapio/            módulo React (loja + admin)
supabase/migrations/             1) schema + RLS + storage + função de pedido   2) carga do cardápio
supabase/functions/create-order/ Edge Function que recalcula os preços no servidor
tests/                           38 testes (preços, adicionais, carrinho, mensagem do WhatsApp, cardápio x PDF)
```

## Instalação (copie as pastas para a raiz do repositório e siga a ordem)

1. **Cliente Supabase.** Em `src/modules/cardapio/lib/supabase.ts`, se o projeto já tem cliente, troque o conteúdo
   por `export { supabase } from "<caminho do seu cliente>";`. Senão, defina `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_ANON_KEY` (veja `.env.example`). **Nunca** use a chave `service_role` no front-end.
2. **Banco.** `supabase db push` (ou cole os dois arquivos de `supabase/migrations/` no SQL Editor, na ordem).
   Se já existirem tabelas com os mesmos nomes (`orders` etc.), **pare e compare antes**: a migração usa
   `create table if not exists` e não altera tabelas existentes. Se você já rodou a versão anterior deste módulo
   (com pagamento e horários), o schema mudou: me avise antes de rodar, para eu preparar uma migração de ajuste.
3. **Administrador.** Crie o usuário em *Authentication → Users* e rode:
   `insert into public.admin_users (user_id) select id from auth.users where email = 'EMAIL_DO_DONO';`
4. **Edge Function.** `supabase functions deploy create-order` e, opcionalmente,
   `supabase secrets set ALLOWED_ORIGINS=https://seudominio.com,https://seuprojeto.pages.dev`.
5. **Rotas.**
   ```tsx
   import { CardapioApp, AdminApp } from "@/modules/cardapio";
   <Route path="/cardapio" element={<CardapioApp />} />
   <Route path="/admin/cardapio" element={<AdminApp />} />
   ```
   Os estilos ficam sob a classe `.cdc` e não afetam o resto da plataforma.
6. **Cloudflare Pages.** Cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
7. **Testes.** `node scripts/run-tests.mjs`
8. **Número do WhatsApp.** Está em `store_settings.whatsapp_number` (padrão `5591989226216`).

Se editar `src/modules/cardapio/lib/pricing.ts`, copie para a função
(`cp src/modules/cardapio/lib/pricing.ts supabase/functions/create-order/pricing.ts`); um teste confere que são idênticos.

## Segurança (resumo)

- O navegador envia só **ids, quantidades e observações**. A função recalcula produto, adicionais, taxa e total
  a partir do banco e ignora qualquer valor em dinheiro vindo do cliente.
- Adicionais pertencem à **categoria**; o servidor recusa adicional de outra categoria.
- Anônimo só lê o cardápio ativo. Pedidos não são legíveis nem graváveis por anônimo (RLS); só a função cria
  e só o administrador lê/atualiza.

## Pendências suas

- **Taxas e bairros:** nenhum foi inventado. Cadastre na aba *Taxas de entrega*; sem isso aparece "a combinar".
- **Sabores de suco/vitamina e marcas de refrigerante:** nenhum cadastrado. Em *Produtos → Editar → Opções*
  o dono cria o grupo e as opções.
- **Fotos:** só 9 produtos têm foto (recortes de baixa resolução do PDF). Os demais mostram "Imagem ilustrativa".
  Troque pelas fotos originais no painel.

## Pontos do PDF que pedem confirmação (nada foi alterado sem você decidir)

1. **"Misto"/"Mixto", "Mixta"/"Mista".** Usei a grafia da **sua lista**: "Misto" (pães) e "Mixta" (tapiocas).
2. **Cebola no Completão.** A tabela inclui na descrição; a página de fotos diz que é opcional. Mantive a tabela.
3. **Nomes iguais em categorias diferentes** ("Com ovo", "Completão"): aparecem como "Pães — Com ovo" no carrinho e no WhatsApp.
4. **"Tapiocas salgadas".** No PDF a seção é só "Tapiocas"; segui a sua lista.
5. **Tapiocas doces abreviadas no PDF** ("Leite Cond.") foram escritas por extenso.
6. **"Molhada"** não tem descrição no PDF e ficou sem.

## O que foi verificado e o que não foi

Verificado: 38 testes (preços idênticos ao PDF, adicionais por categoria, formato exato da mensagem, cópia do
servidor idêntica à do navegador); checagem de tipos estrita sem erros; fluxo completo no Chromium em tela de
celular com banco simulado (pedido → painel → mudança de preço refletida na loja).

**Não verificado** (sem acesso ao seu Supabase): as migrações SQL num Postgres real, a Edge Function no Deno,
as políticas RLS reais, upload de foto e login do administrador. Rode as etapas 2–4 num projeto de teste primeiro.
