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
npm run mockups     # gera public/exemplos/* a partir de mockups/* (exemplos de sites do portfólio)
npm run build
```

## Configurar o Supabase (uma vez)

1. Crie um projeto em supabase.com (região São Paulo).
2. **SQL Editor:** cole e rode `supabase/migrations/0001_crm.sql`. Opcional: `supabase/seed.sql` (dados de demonstração marcados `demo`).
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
| Portfólio de reserva (quando o CRM está vazio) | `src/content/portfolio.ts` |

## Segurança

- RLS em todas as tabelas: só quem está em `team_members` lê ou grava. Anônimo não lê nada; a vitrine pública é a view `public_portfolio` (só colunas seguras de projetos entregues e marcados).
- Formulário público: validação com zod, honeypot, tempo mínimo de preenchimento, limite de 3 envios / 10 min por IP (anonimizado), gravação só no servidor com service role.
- Headers: CSP, HSTS, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy (`next.config.ts`); painel com `X-Robots-Tag: noindex`.
- Login: mensagem única para erro (não revela se o e-mail existe), redirecionamento só para rotas internas do painel.

Pendências conhecidas (`npm audit`): `postcss` interno do Next (só afeta CSS processado no build, sai no Next 16) e `zod` 3 (afeta validação de listas grandes, que o app não faz; sai no zod 4).
