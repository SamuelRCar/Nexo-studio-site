# Site NEXO + Painel CRM

Site de vendas (bio do Instagram) e painel interno da equipe, num app Next.js só.

- **Público:** `/` (one-page), `/portfolio`, `/privacidade`, `sitemap.xml`, `robots.txt`, imagem de compartilhamento.
- **Painel (login, só convite):** `/painel` visão geral · leads · clientes · projetos · financeiro · agenda · equipe.

Stack: Next.js 15 (App Router) · Tailwind v4 · Supabase (Auth + Postgres com RLS) · Motion · Vercel.

## Rodar local

```bash
npm install
cp .env.example .env.local   # preencha
npm run dev                  # http://localhost:3000
```

Sem Supabase o site público funciona (portfólio de reserva, formulário avisa para usar o WhatsApp) e o painel redireciona para o login.

## Checks

```bash
npm run lint && npx tsc --noEmit
npm test            # regras de lead e de cobrança (vitest)
npm run test:rls    # migração + políticas RLS num Postgres embutido (PGlite)
npm run mockups     # gera public/exemplos/* (página inteira, desktop e celular) a partir de mockups/*
npm run build
```

## Configurar o Supabase (uma vez)

1. Crie um projeto em supabase.com (região São Paulo).
2. **SQL Editor:** cole e rode `supabase/migrations/0001_crm.sql` depois `supabase/migrations/0002_painel.sql` (links e mensalidade do cliente, checklist de projeto, modelos de mensagem e chave Pix) e `supabase/migrations/0003_contabilidade.sql` (plano de contas, centros de custo, contas a pagar, orçamento e sócios). Opcional: `supabase/seed.sql` (dados de demonstração marcados `demo`).
3. **Authentication → Sign In / Providers:** desligue **Allow new users to sign up** (cadastro só por convite).
4. **Authentication → URL Configuration:** Site URL = o endereço do site; em Redirect URLs adicione `https://SEU-DOMINIO/auth/confirm` e `http://localhost:3000/auth/confirm`.
5. **Authentication → Emails → Invite user** e **Reset password:** troque o link do botão para
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite` (no reset use `type=recovery`).
6. Copie **URL**, **anon key** e **service role key** (Project Settings → API) para `web/.env.local`. A service role é secreta: só nesse arquivo e na Vercel, nunca em chat.
7. Confira tudo e crie o seu acesso (no terminal, dentro de `web`):
   ```bash
   npm run doctor        # diz o que falta, sem imprimir chaves
   npm run criar-admin   # pede e-mail, nome e senha (digitada oculta) e cria o administrador
   ```
   Reinicie `npm run dev` e entre em `/entrar`. Os próximos membros você convida pelo painel, em **Equipe**.

Se o login não entra: `npm run doctor` aponta a causa (arquivo sem chaves, tabelas não criadas ou nenhum administrador).

## Publicar na Vercel

1. vercel.com → **Add New Project** → importe o repositório; **Root Directory = `web`**.
2. Environment Variables: as de `.env.example` (service role como **Sensitive**). Em Preview use um projeto Supabase separado, se puder.
3. Deploy. Depois do domínio: **Settings → Domains**, e atualize `NEXT_PUBLIC_SITE_URL` + Site URL do Supabase.
4. Settings → Deployment Protection: deixe os previews protegidos.

## Aparecer no Google

1. Com o domínio no ar, cadastre em **Google Search Console** (verificação por DNS) e envie `https://SEU-DOMINIO/sitemap.xml`.
2. Crie o **Perfil da Empresa no Google** (NEXO, Araxá, MG, área de atendimento Brasil, link do site e WhatsApp).
3. Use o mesmo nome, cidade e WhatsApp em todo lugar (site, Instagram, perfil): o Google cruza esses dados.
4. Cada projeto entregue marcado "Mostrar no site" vira conteúdo novo no portfólio.

O site já entrega: título e descrição por página, canonical, Open Graph, JSON-LD (`ProfessionalService`, ofertas e `FAQPage`), sitemap, robots bloqueando o painel, um H1 por página e LCP rápido.

## Onde editar o conteúdo

| O quê | Arquivo |
|---|---|
| WhatsApp, cidade, descrição | `src/lib/site.ts` |
| Serviços, etapas, perguntas | `src/content/home.ts` |
| Pacotes, extras e preços | `src/content/pacotes.ts` |
| Exemplos do portfólio (quando o CRM está vazio) | `src/content/portfolio.ts` + `mockups/*` |

## Segurança

- RLS em todas as tabelas: só quem está em `team_members` lê ou grava. Anônimo não lê nada; a vitrine pública é a view `public_portfolio` (só colunas seguras de projetos entregues e marcados).
- Formulário público: validação com zod, honeypot, tempo mínimo de preenchimento, limite de 3 envios / 10 min por IP (anonimizado), gravação só no servidor com service role.
- Headers: CSP, HSTS, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy (`next.config.ts`); painel com `X-Robots-Tag: noindex`.
- Login: mensagem única para erro (não revela se o e-mail existe), redirecionamento só para rotas internas do painel.

Pendências conhecidas (`npm audit`): `postcss` interno do Next (só afeta CSS processado no build, sai no Next 16) e `zod` 3 (afeta validação de listas grandes, que o app não faz; sai no zod 4).

## Exemplos de sites (vitrine do portfólio)

Os 6 exemplos são sites fictícios feitos em HTML/CSS em `mockups/<nome>/index.html` (Brasa & Sal, Casa Vero, Atelier Maré, Rua Sete, Ferraz & Lima, Dra. Helena Assis). O comando `npm run mockups` abre o Edge/Chrome instalado, captura a **página inteira** em desktop (1440 px) e celular (390 px) e grava `public/exemplos/*.webp` mais `src/content/exemplos.generated.json` (tamanho real de cada imagem, usado para a página rolar por dentro na vitrine). Também gera `hero-phone.webp`, o site que roda no celular do hero.

- Fotos: Pexels (licença gratuita, uso comercial, sem atribuição). Lista com origem em `mockups/_photos/CREDITOS.md`. Para usar uma foto real de cliente, troque o arquivo e rode `npm run mockups`.
- Quando o CRM tiver projetos marcados "Mostrar no site" (status Entregue), eles substituem os exemplos automaticamente.
