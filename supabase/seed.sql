-- Dados de demonstração para testar o painel. Rodar DEPOIS da migração.
-- Para apagar: delete from clients where notas = 'demo'; delete from events where notas = 'demo';
with c as (
  insert into clients (empresa, contato_nome, whatsapp, cidade, notas)
  values ('Padaria Demo', 'Maria (demo)', '5538900000001', 'Montes Claros', 'demo')
  returning id
), p as (
  insert into projects (client_id, titulo, tipo, status, valor, data_fechamento, data_entrega, forma_pagamento, parcelas)
  select id, 'Landing de encomendas', 'landing'::tipo_projeto, 'em_andamento'::status_projeto, 1497, current_date - 10, current_date + 12, 'pix'::forma_pagamento, 2 from c
  returning id
)
insert into charges (project_id, descricao, vencimento, valor, forma)
select id, 'Parcela 1/2', current_date - 3, 748.50, 'pix'::forma_pagamento from p
union all
select id, 'Parcela 2/2', current_date + 27, 748.50, 'pix'::forma_pagamento from p;

insert into events (titulo, tipo, inicio, fim, notas)
values ('Reunião de aprovação (demo)', 'reuniao',
        date_trunc('day', now()) + interval '1 day 14 hours',
        date_trunc('day', now()) + interval '1 day 15 hours', 'demo');
