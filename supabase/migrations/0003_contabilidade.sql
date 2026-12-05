-- NEXO CRM — rodada 5: Contabilidade gerencial (contas a pagar, plano de contas, centros de custo,
-- orçamento, sócios). Rodar depois da 0002 (SQL Editor do Supabase).
--
-- O que NÃO é tabela nova, para não duplicar: clientes (ganham CPF/CNPJ e situação), contratos de
-- projeto (projects), contas a receber (charges), MRR (mensalidade do cliente), lançamentos (saem
-- das cobranças + contas a pagar + movimentos dos sócios) e DRE / fluxo / indicadores (calculados).

-- Clientes: dados que a contabilidade precisa -------------------------------------------
alter table clients
  add column cpf_cnpj text check (cpf_cnpj is null or char_length(cpf_cnpj) <= 20),
  add column situacao text not null default 'ativo' check (situacao in ('ativo', 'prospect', 'inativo'));

-- Plano de contas --------------------------------------------------------------------------
create table accounts (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (char_length(codigo) between 1 and 20),
  nome text not null check (char_length(nome) between 1 and 120),
  grupo text not null check (char_length(grupo) between 1 and 60),
  natureza text not null check (natureza in ('Devedora', 'Credora')),
  -- em qual linha do DRE a conta entra (nulo = conta de balanço, fora do DRE)
  dre_linha text check (dre_linha is null or dre_linha in ('receita', 'deducao', 'custo', 'despesa', 'fin_receita', 'fin_despesa')),
  no_fluxo boolean not null default true,
  obs text check (char_length(obs) <= 300),
  ordem int not null default 1000,
  created_at timestamptz not null default now()
);

-- Centros de custo ---------------------------------------------------------------------------
create table cost_centers (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (char_length(codigo) between 1 and 20),
  nome text not null check (char_length(nome) between 1 and 80),
  responsavel text check (char_length(responsavel) <= 80),
  orcamento_mensal numeric(12,2) not null default 0 check (orcamento_mensal >= 0),
  obs text check (char_length(obs) <= 300),
  created_at timestamptz not null default now()
);

-- Contas a pagar --------------------------------------------------------------------------------
create table payables (
  id uuid primary key default gen_random_uuid(),
  fornecedor text not null check (char_length(fornecedor) between 1 and 120),
  account_id uuid not null references accounts (id) on delete restrict,
  cost_center_id uuid references cost_centers (id) on delete set null,
  descricao text check (char_length(descricao) <= 160),
  emissao date,
  vencimento date not null,
  competencia date not null,           -- mês a que a despesa pertence (DRE)
  valor numeric(12,2) not null check (valor > 0),
  status status_cobranca not null default 'pendente',
  pago_em date,
  forma forma_pagamento,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'pago' or pago_em is not null)
);
create index on payables (vencimento) where status = 'pendente';
create index on payables (competencia);
create trigger t_payables before update on payables for each row execute function touch_updated_at();

-- Orçamento (meta por mês e conta; o realizado é calculado) -------------------------------------------
create table budgets (
  id uuid primary key default gen_random_uuid(),
  mes date not null check (extract(day from mes) = 1),
  account_id uuid not null references accounts (id) on delete cascade,
  cost_center_id uuid references cost_centers (id) on delete cascade,
  orcado numeric(12,2) not null check (orcado >= 0),
  created_at timestamptz not null default now()
);
create unique index budgets_unico on budgets (mes, account_id, coalesce(cost_center_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- Sócios e movimentações ----------------------------------------------------------------------------------
create table partners (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 80),
  participacao numeric(5,2) not null default 0 check (participacao between 0 and 100),
  created_at timestamptz not null default now()
);

create table partner_moves (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners (id) on delete restrict,
  data date not null,
  tipo text not null check (tipo in ('aporte', 'emprestimo', 'devolucao', 'prolabore', 'distribuicao', 'reembolso')),
  descricao text check (char_length(descricao) <= 160),
  valor numeric(12,2) not null check (valor > 0),
  documento text check (char_length(documento) <= 80),
  aprovado_por text check (char_length(aprovado_por) <= 80),
  created_at timestamptz not null default now()
);
create index on partner_moves (data);

-- RLS: só a equipe -------------------------------------------------------------------------------------------
alter table accounts enable row level security;
alter table cost_centers enable row level security;
alter table payables enable row level security;
alter table budgets enable row level security;
alter table partners enable row level security;
alter table partner_moves enable row level security;
create policy crm_accounts on accounts for all to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_cost_centers on cost_centers for all to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_payables on payables for all to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_budgets on budgets for all to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_partners on partners for all to authenticated using (is_team_member()) with check (is_team_member());
create policy crm_partner_moves on partner_moves for all to authenticated using (is_team_member()) with check (is_team_member());
revoke all on accounts, cost_centers, payables, budgets, partners, partner_moves from anon;

-- Dados iniciais da planilha: plano de contas (37 contas) e centros de custo ----------------------------------------------
insert into accounts (codigo, nome, grupo, natureza, dre_linha, no_fluxo, obs, ordem) values
('1.1.01', 'Caixa', 'Ativo Circulante', 'Devedora', null, true, null, 10),
('1.1.02', 'Bancos conta movimento', 'Ativo Circulante', 'Devedora', null, true, null, 20),
('1.1.03', 'Aplicações financeiras', 'Ativo Circulante', 'Devedora', null, true, null, 30),
('1.1.04', 'Clientes a receber', 'Ativo Circulante', 'Devedora', null, false, null, 40),
('1.1.05', 'Adiantamentos a fornecedores', 'Ativo Circulante', 'Devedora', null, true, null, 50),
('1.2.01', 'Equipamentos', 'Ativo Não Circulante', 'Devedora', null, true, null, 60),
('1.2.02', 'Softwares/licenças capitalizáveis', 'Ativo Não Circulante', 'Devedora', null, true, 'Validar critério de capitalização', 70),
('1.2.99', 'Depreciação/amortização acumulada', 'Ativo Não Circulante', 'Credora', null, false, 'Conta redutora', 80),
('2.1.01', 'Fornecedores', 'Passivo Circulante', 'Credora', null, false, null, 90),
('2.1.02', 'Impostos a recolher', 'Passivo Circulante', 'Credora', null, true, null, 100),
('2.1.03', 'Pró-labore/encargos a pagar', 'Passivo Circulante', 'Credora', null, true, null, 110),
('2.1.04', 'Empréstimos de curto prazo', 'Passivo Circulante', 'Credora', null, true, null, 120),
('2.2.01', 'Empréstimos de longo prazo', 'Passivo Não Circulante', 'Credora', null, true, null, 130),
('3.1.01', 'Capital social', 'Patrimônio Líquido', 'Credora', null, true, null, 140),
('3.1.02', 'Lucros/prejuízos acumulados', 'Patrimônio Líquido', 'Credora', null, false, null, 150),
('3.1.03', 'Distribuição de lucros a pagar', 'Patrimônio Líquido', 'Devedora', null, true, 'Validar apresentação contábil', 160),
('4.1.01', 'Receita - desenvolvimento de sites', 'Receita', 'Credora', 'receita', true, null, 170),
('4.1.02', 'Receita - sistemas e software', 'Receita', 'Credora', 'receita', true, null, 180),
('4.1.03', 'Receita - projetos de IA', 'Receita', 'Credora', 'receita', true, null, 190),
('4.1.04', 'Receita - hospedagem/manutenção', 'Receita', 'Credora', 'receita', true, null, 200),
('4.1.05', 'Receita - suporte/serviços recorrentes', 'Receita', 'Credora', 'receita', true, null, 210),
('4.1.06', 'Receita - design/conteúdo', 'Receita', 'Credora', 'receita', true, null, 220),
('4.1.99', 'Deduções/tributos sobre receita', 'Deduções', 'Devedora', 'deducao', true, null, 230),
('5.1.01', 'Hospedagem/servidores', 'Custos', 'Devedora', 'custo', true, null, 240),
('5.1.02', 'APIs e consumo de IA', 'Custos', 'Devedora', 'custo', true, null, 250),
('5.1.03', 'Terceiros/subcontratação', 'Custos', 'Devedora', 'custo', true, null, 260),
('5.1.04', 'Mão de obra direta', 'Custos', 'Devedora', 'custo', true, null, 270),
('6.1.01', 'Marketing e publicidade', 'Despesas Operacionais', 'Devedora', 'despesa', true, null, 280),
('6.1.02', 'Comercial e vendas', 'Despesas Operacionais', 'Devedora', 'despesa', true, null, 290),
('6.1.03', 'Contabilidade e jurídico', 'Despesas Operacionais', 'Devedora', 'despesa', true, null, 300),
('6.1.04', 'Softwares e assinaturas administrativas', 'Despesas Operacionais', 'Devedora', 'despesa', true, null, 310),
('6.1.05', 'Internet/telefonia', 'Despesas Operacionais', 'Devedora', 'despesa', true, null, 320),
('6.1.06', 'Pró-labore', 'Despesas Operacionais', 'Devedora', 'despesa', true, null, 330),
('6.1.07', 'Treinamentos', 'Despesas Operacionais', 'Devedora', 'despesa', true, null, 340),
('6.1.08', 'Despesas bancárias', 'Despesas Operacionais', 'Devedora', 'despesa', true, null, 350),
('7.1.01', 'Receitas financeiras', 'Resultado Financeiro', 'Credora', 'fin_receita', true, null, 360),
('7.1.02', 'Despesas financeiras/juros', 'Resultado Financeiro', 'Devedora', 'fin_despesa', true, null, 370);

insert into cost_centers (codigo, nome, responsavel, obs) values
('CC01', 'Desenvolvimento', null, 'Sites e sistemas'),
('CC02', 'Infraestrutura', null, 'Hospedagem, cloud e APIs'),
('CC03', 'Comercial e marketing', null, 'Aquisição e vendas'),
('CC04', 'Administrativo', null, 'Contabilidade e gestão'),
('CC05', 'Projetos de IA', null, 'Projetos de inteligência artificial');
