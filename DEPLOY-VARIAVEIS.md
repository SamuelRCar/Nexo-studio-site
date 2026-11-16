# Variáveis para publicar (Netlify)

Netlify → Site configuration → Environment variables → Add a variable.
Os valores NÃO ficam neste arquivo. Copie do seu `.env.local` (só no seu computador).

| Nome | De onde vem | Observação |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL | pública |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → API Keys → Publishable key | pública |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API Keys → Secret keys (use a **nova**) | **secreta**: marque "Contains secret values" |
| `LEAD_IP_SALT` | o mesmo texto do `.env.local` | secreta |
| `NEXT_PUBLIC_SITE_URL` | endereço final, sem barra no fim (ex.: `https://nome.netlify.app`) | troque pelo domínio próprio depois |

`NODE_VERSION` e `SECRETS_SCAN_OMIT_KEYS` já estão no `netlify.toml`.

Depois de mudar qualquer variável: Deploys → Trigger deploy → Deploy site.

## Supabase (Authentication → URL Configuration)
- Site URL: o mesmo endereço de `NEXT_PUBLIC_SITE_URL`
- Redirect URLs: `https://SEU-SITE/auth/confirm`

## Antes de publicar
1. Trocar a chave secreta do Supabase (a antiga apareceu no chat).
2. Trocar a senha do admin em `/painel/senha`.
