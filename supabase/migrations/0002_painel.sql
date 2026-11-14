-- NEXO CRM — rodada 4: links e mensalidade do cliente, cobrança por cliente, checklist de projeto,
-- modelos de mensagem e configurações. Rodar depois da 0001 (SQL Editor do Supabase).

-- Clientes: site, CRM e mensalidade ----------------------------------------------
alter table clients
  add column link_site text check (link_site is null or link_site ~* '^https?://'),
  add column link_crm text check (link_crm is null or link_crm ~* '^https?://'),
  add column mensalidade_valor numeric(12,2) check (mensalidade_valor is null or mensalidade_valor >= 0),
  add column mensalidade_dia smallint check (mensalidade_dia between 1 and 31),
  add column mensalidade_ativa boolean not null default false;

-- Cobranças: podem ser do cliente (mensalidade) sem projeto --------------------------
alter table charges alter column project_id drop not null;
alter table charges add column client_id uuid references clients (id) on delete cascade;
alter table charges add column mensalidade_ref text check (mensalidade_ref is null or mensalidade_ref ~ '^\d{4}-\d{2}$');
update charges c set client_id = p.client_id from projects p where p.id = c.project_id;
alter table charges alter column client_id set not null;
create index on charges (client_id);
-- no máximo uma mensalidade por cliente por mês
create unique index charges_mensalidade_unica on charges (client_id, mensalidade_ref) where mensalidade_ref is not null;

-- se vier com projeto, o cliente é o do projeto
create or replace function charges_fill_client() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.project_id is not null then
    select client_id into new.client_id from projects where id = new.project_id;
  end if;
  return new;
end;
$$;
create trigger t_charges_client before insert or update on charges for each row execute function charges_fill_client();

-- Checklist de entrega ---------------------------------------------------------------
create table project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 120),
  feito boolean not null default false,
  ordem int not null default 100,
  created_at timestamptz not null default now()
);
create index on project_tasks (project_id);

-- Modelos de mensagem -------------------------------------------------------------------
create table message_templates (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 80),
  categoria text not null default 'outro' check (categoria in ('cobranca', 'pagamento', 'relacionamento', 'outro')),
  -- quando o botão "Cobrar" escolhe este modelo sozinho
  gatilho text check (gatilho is null or gatilho in ('em_breve', 'hoje', 'atrasada', 'atrasada_firme', 'paga')),
  texto text not null check (char_length(texto) between 1 and 1500),
  ordem int not null default 100,
  created_at timestamptz not null default now()
);

-- Configurações simples (ex.: chave Pix) -------------------------------------------------
create table app_settings (
  chave text primary key check (char_length(chave) between 1 and 40),
  valor text not null check (char_length(valor) <= 500)
);

-- RLS --------------------------------------------------------------------------------
alter table project_tasks enable row level security;
alter table message_templates enable row level security;
alter table app_settings enable row level security;
create policy crm_tasks on project_tasks for all to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_templates on message_templates for all to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_settings on app_settings for all to authenticated using (is_team_member()) with check (is_team_member());
revoke all on project_tasks, message_templates, app_settings from anon;

-- Modelos iniciais --------------------------------------------------------------------------
insert into message_templates (titulo, categoria, gatilho, texto, ordem) values
('Lembrete amigável (vence em breve)', 'cobranca', 'em_breve',
 $m$Olá, {nome}! Tudo bem? Passando para lembrar que a cobrança "{descricao}" no valor de {valor} vence em {vencimento}.

Pix: {pix}

Qualquer dúvida é só me chamar. Obrigado!$m$, 10),
('Vence hoje', 'cobranca', 'hoje',
 $m$Olá, {nome}! A cobrança "{descricao}" ({valor}) vence hoje.

Pix: {pix}

Quando fizer o pagamento, me envie o comprovante por aqui. Obrigado!$m$, 20),
('Atrasada (primeiro aviso)', 'cobranca', 'atrasada',
 $m$Olá, {nome}! Tudo bem? Notei que a cobrança "{descricao}" ({valor}), que venceu em {vencimento}, ainda não aparece como paga aqui.

Pix: {pix}

Se já pagou, me envie o comprovante que eu dou baixa. Se precisar de ajuda ou de outra data, me avise.$m$, 30),
('Atrasada (cobrança firme)', 'cobranca', 'atrasada_firme',
 $m$Olá, {nome}. A cobrança "{descricao}" ({valor}) está em atraso há {dias_atraso} dias (vencimento em {vencimento}).

Preciso regularizar até o fim desta semana para manter o serviço em dia.

Pix: {pix}

Podemos combinar uma data? Fico no aguardo.$m$, 40),
('Pagamento recebido', 'pagamento', 'paga',
 $m$Olá, {nome}! Recebi o pagamento de {valor} ({descricao}). Muito obrigado! 🙌$m$, 50),
('Enviar chave Pix', 'pagamento', null,
 $m$Olá, {nome}! Segue a chave Pix para o pagamento de {valor}:

{pix}

Depois me envie o comprovante, por favor.$m$, 60),
('Boas-vindas ao cliente', 'relacionamento', null,
 $m$Olá, {nome}! Bem-vindo(a) à NEXO. Vamos começar o projeto "{projeto}" da {empresa}.

Para o briefing, preciso do seu logo, das cores da marca, dos textos e das fotos que você já tem. Pode me enviar por aqui mesmo.$m$, 70),
('Entrega do projeto', 'relacionamento', null,
 $m$Olá, {nome}! O projeto "{projeto}" está no ar: {link_site}

Dê uma olhada com calma e me diga se quer ajustar algo. Fico à disposição!$m$, 80),
('Pedido de avaliação', 'relacionamento', null,
 $m$Olá, {nome}! Foi um prazer trabalhar com a {empresa}. Se você estiver satisfeito(a), pode deixar uma avaliação curta sobre a NEXO? Ajuda muito um estúdio pequeno como o nosso. Obrigado!$m$, 90);
