-- NEXO CRM — schema inicial
-- Rodar no Supabase: SQL Editor → colar e executar (ou `supabase db push`).
-- Regra: toda tabela tem RLS; só membros da equipe (team_members) leem e escrevem.

create extension if not exists "pgcrypto";

-- Tipos -----------------------------------------------------------------------
create type tipo_projeto as enum ('landing', 'site', 'sistema', 'identidade');
create type status_projeto as enum ('proposta', 'em_andamento', 'entregue', 'pausado', 'cancelado');
create type forma_pagamento as enum ('pix', 'boleto', 'cartao', 'transferencia', 'dinheiro');
create type status_cobranca as enum ('pendente', 'pago', 'cancelado');
create type tipo_evento as enum ('reuniao', 'entrega', 'cobranca', 'outro');
create type status_lead as enum ('novo', 'em_conversa', 'virou_cliente', 'perdido');
create type papel_equipe as enum ('admin', 'membro');

-- Equipe ----------------------------------------------------------------------
create table team_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  papel papel_equipe not null default 'membro',
  created_at timestamptz not null default now()
);

-- security definer: consulta team_members sem cair na própria RLS (evita recursão)
create or replace function is_team_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where user_id = auth.uid());
$$;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where user_id = auth.uid() and papel = 'admin');
$$;

revoke all on function is_team_member() from public;
revoke all on function is_admin() from public;
grant execute on function is_team_member() to authenticated;
grant execute on function is_admin() to authenticated;

-- Clientes --------------------------------------------------------------------
create table clients (
  id uuid primary key default gen_random_uuid(),
  empresa text not null check (char_length(empresa) between 1 and 120),
  contato_nome text check (char_length(contato_nome) <= 120),
  whatsapp text check (char_length(whatsapp) <= 20),
  email text check (char_length(email) <= 160),
  instagram text check (char_length(instagram) <= 60),
  cidade text check (char_length(cidade) <= 80),
  notas text check (char_length(notas) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Projetos --------------------------------------------------------------------
create table projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 120),
  tipo tipo_projeto not null,
  status status_projeto not null default 'proposta',
  valor numeric(12,2) check (valor >= 0),
  data_fechamento date,           -- fechamento / assinatura do contrato
  data_entrega date,
  forma_pagamento forma_pagamento,
  parcelas smallint check (parcelas between 1 and 48),
  link_site text check (link_site is null or link_site ~* '^https?://'),
  notas text check (char_length(notas) <= 4000),
  -- vitrine pública
  mostrar_no_site boolean not null default false,
  resumo_publico text check (char_length(resumo_publico) <= 200),
  capa_url text check (capa_url is null or capa_url ~* '^(https://|/)'),
  ordem_portfolio int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on projects (client_id);

-- Cobranças -------------------------------------------------------------------
create table charges (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  descricao text check (char_length(descricao) <= 120),
  vencimento date not null,
  valor numeric(12,2) not null check (valor > 0),
  forma forma_pagamento,
  status status_cobranca not null default 'pendente',
  pago_em date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'pago' or pago_em is not null)
);
create index on charges (vencimento) where status = 'pendente';

-- Agenda ----------------------------------------------------------------------
create table events (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 120),
  tipo tipo_evento not null default 'reuniao',
  inicio timestamptz not null,
  fim timestamptz,
  client_id uuid references clients (id) on delete set null,
  project_id uuid references projects (id) on delete set null,
  notas text check (char_length(notas) <= 2000),
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  check (fim is null or fim >= inicio)
);
create index on events (inicio);

-- Leads (formulário do site) ----------------------------------------------------
create table leads (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 2 and 80),
  whatsapp text not null check (whatsapp ~ '^55[0-9]{10,11}$'),
  tipo text not null check (tipo in ('landing','site','sistema','identidade','nao_sei')),
  mensagem text check (char_length(mensagem) <= 1000),
  origem text not null default 'site',
  status status_lead not null default 'novo',
  client_id uuid references clients (id) on delete set null,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index on leads (ip_hash, created_at);

-- updated_at automático ---------------------------------------------------------
create or replace function touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger t_clients before update on clients for each row execute function touch_updated_at();
create trigger t_projects before update on projects for each row execute function touch_updated_at();
create trigger t_charges before update on charges for each row execute function touch_updated_at();

-- RLS -------------------------------------------------------------------------
alter table team_members enable row level security;
alter table clients enable row level security;
alter table projects enable row level security;
alter table charges enable row level security;
alter table events enable row level security;
alter table leads enable row level security;

-- Equipe: membros veem a equipe; só admin altera
create policy team_select on team_members for select to authenticated using (is_team_member());
create policy team_admin_insert on team_members for insert to authenticated with check (is_admin());
create policy team_admin_update on team_members for update to authenticated using (is_admin()) with check (is_admin());
create policy team_admin_delete on team_members for delete to authenticated using (is_admin() and user_id <> auth.uid());

-- Dados do CRM: membros fazem tudo
create policy crm_clients on clients for all to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_projects on projects for all to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_charges on charges for all to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_events on events for all to authenticated using (is_team_member()) with check (is_team_member());
-- Leads: membros leem, atualizam e apagam; INSERT só pelo servidor (service role), nunca pelo navegador
create policy crm_leads_select on leads for select to authenticated using (is_team_member());
create policy crm_leads_update on leads for update to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_leads_delete on leads for delete to authenticated using (is_team_member());

-- anon não toca nas tabelas
revoke all on team_members, clients, projects, charges, events, leads from anon;

-- Vitrine pública: só colunas seguras dos projetos marcados ---------------------
-- A view roda como dona (security_invoker = false), então o anon vê só estas colunas e linhas.
create view public_portfolio as
  select p.id, p.titulo, p.tipo::text as tipo, p.resumo_publico as resumo, p.capa_url, p.link_site,
         p.ordem_portfolio as ordem
  from projects p
  where p.mostrar_no_site = true and p.status = 'entregue';

revoke all on public_portfolio from anon, authenticated;
grant select on public_portfolio to anon, authenticated;
