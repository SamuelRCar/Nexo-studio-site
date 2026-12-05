// Roda a migração num Postgres embutido com um "auth" simulado e testa a RLS.
import { PGlite } from "@electric-sql/pglite";

import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const seed = args.pop();
const migrations = args;
const db = new PGlite();

await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated, service_role;
`);
for (const m of migrations) await db.exec(readFileSync(m, "utf8").replace(/create extension[^;]*;/, ""));
// Supabase concede DML ao authenticated por padrão (a RLS filtra)
await db.exec(`
  grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
  grant all on all tables in schema public to service_role;
`);
await db.exec(readFileSync(seed, "utf8"));

const ADMIN = "11111111-1111-1111-1111-111111111111";
const MEMBRO = "22222222-2222-2222-2222-222222222222";
const ESTRANHO = "33333333-3333-3333-3333-333333333333";
await db.exec(`
  insert into auth.users values ('${ADMIN}','a@x'),('${MEMBRO}','m@x'),('${ESTRANHO}','e@x');
  insert into team_members values ('${ADMIN}','Admin','admin',now()),('${MEMBRO}','Membro','membro',now());
  update projects set mostrar_no_site = true, status = 'entregue', resumo_publico = 'ok';
  insert into leads (nome, whatsapp, tipo) values ('Lead Teste', '5538999990000', 'site');
`);

let fails = 0;
async function as(role, sub, sql) {
  await db.exec(`reset role; select set_config('request.jwt.sub', '${sub ?? ""}', false); set role ${role};`);
  try {
    const r = await db.query(sql);
    return { ok: true, rows: r.rows, affected: r.affectedRows };
  } catch (e) {
    return { ok: false, err: e.message };
  } finally {
    await db.exec("reset role;");
  }
}
function check(name, cond, detail) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  -> " + JSON.stringify(detail)}`);
  if (!cond) fails++;
}

let r;
r = await as("anon", null, "select * from clients");
check("anon não lê clients", !r.ok, r);
r = await as("anon", null, "select * from leads");
check("anon não lê leads", !r.ok, r);
r = await as("anon", null, "insert into leads (nome, whatsapp, tipo) values ('Robo','5538999990001','site')");
check("anon não insere lead direto", !r.ok, r);
r = await as("anon", null, "select * from public_portfolio");
check("anon lê a vitrine", r.ok && r.rows.length === 1, r);
check("vitrine não expõe valor nem cliente", r.ok && !("valor" in r.rows[0]) && !("client_id" in r.rows[0]), r.rows?.[0]);

r = await as("authenticated", ESTRANHO, "select * from clients");
check("logado fora da equipe vê 0 clientes", r.ok && r.rows.length === 0, r);
r = await as("authenticated", ESTRANHO, "select * from charges");
check("logado fora da equipe vê 0 cobranças", r.ok && r.rows.length === 0, r);
r = await as("authenticated", ESTRANHO, "insert into clients (empresa) values ('Invasor')");
check("logado fora da equipe não cria cliente", !r.ok, r);
r = await as("authenticated", ESTRANHO, `insert into team_members values ('${ESTRANHO}','Eu','admin',now())`);
check("logado fora da equipe não se promove", !r.ok, r);

r = await as("authenticated", MEMBRO, "select * from clients");
check("membro vê clientes", r.ok && r.rows.length === 1, r);
r = await as("authenticated", MEMBRO, "insert into clients (empresa) values ('Nova Empresa') returning id");
check("membro cria cliente", r.ok, r);
r = await as("authenticated", MEMBRO, "select * from leads");
check("membro vê leads", r.ok && r.rows.length === 1, r);
r = await as("authenticated", MEMBRO, `update team_members set papel = 'admin' where user_id = '${MEMBRO}'`);
check("membro não vira admin", r.ok ? r.affected === 0 : true, r);
r = await as("authenticated", MEMBRO, "insert into leads (nome, whatsapp, tipo) values ('X','5538999990002','site')");
check("membro não insere lead pelo navegador", !r.ok, r);

r = await as("authenticated", ADMIN, `delete from team_members where user_id = '${ADMIN}'`);
check("admin não se remove", r.ok && r.affected === 0, r);
r = await as("authenticated", ADMIN, `update team_members set papel = 'admin' where user_id = '${MEMBRO}'`);
check("admin promove membro", r.ok && r.affected === 1, r);

r = await as("service_role", null, "insert into leads (nome, whatsapp, tipo, ip_hash) values ('Site','5538999990003','landing','abc')");
check("servidor (service role) grava lead", r.ok, r);
r = await as("service_role", null, "insert into leads (nome, whatsapp, tipo) values ('Site','123','landing')");
check("banco rejeita WhatsApp inválido", !r.ok, r);
r = await as("authenticated", MEMBRO, "update charges set status = 'pago' where status = 'pendente'");
check("cobrança paga exige data de pagamento", !r.ok, r);


// Rodada 4 -------------------------------------------------------------------------
r = await as("anon", null, "select * from message_templates");
check("anon não lê modelos de mensagem", !r.ok, r);
r = await as("authenticated", ESTRANHO, "select * from message_templates");
check("fora da equipe vê 0 modelos", r.ok && r.rows.length === 0, r);
r = await as("authenticated", MEMBRO, "select * from message_templates");
check("membro vê os modelos iniciais", r.ok && r.rows.length >= 8, r);
r = await as("authenticated", ESTRANHO, "insert into app_settings values ('pix','x')");
check("fora da equipe não grava configuração", !r.ok, r);
r = await as("authenticated", MEMBRO, "insert into app_settings values ('pix','chave-teste')");
check("membro grava configuração", r.ok, r);
r = await as("authenticated", ESTRANHO, "select * from project_tasks");
check("fora da equipe vê 0 tarefas", r.ok && r.rows.length === 0, r);

r = await as("authenticated", MEMBRO, "select client_id from charges limit 1");
check("cobrança antiga ganhou client_id (trigger/backfill)", r.ok && r.rows[0]?.client_id, r);
await db.exec("reset role;");
const cli = (await db.query("select id from clients limit 1")).rows[0].id;
r = await as("authenticated", MEMBRO, `insert into charges (client_id, descricao, vencimento, valor, mensalidade_ref) values ('${cli}','Mensalidade 11/2026', current_date, 80, '2026-11')`);
check("mensalidade sem projeto é aceita", r.ok, r);
r = await as("authenticated", MEMBRO, `insert into charges (client_id, descricao, vencimento, valor, mensalidade_ref) values ('${cli}','Mensalidade 11/2026', current_date, 80, '2026-11')`);
check("mensalidade duplicada no mesmo mês é recusada", !r.ok, r);
r = await as("authenticated", MEMBRO, `update clients set link_site = 'javascript:alert(1)' where id = '${cli}'`);
check("link do site só aceita http(s)", !r.ok, r);
r = await as("authenticated", MEMBRO, `update clients set mensalidade_dia = 32 where id = '${cli}'`);
check("dia da mensalidade fora de 1–31 é recusado", !r.ok, r);
r = await as("authenticated", MEMBRO, `update clients set link_site = 'https://exemplo.com.br', link_crm = 'https://crm.exemplo.com.br', mensalidade_valor = 80, mensalidade_dia = 10, mensalidade_ativa = true where id = '${cli}'`);
check("membro salva site, CRM e mensalidade", r.ok && r.affected === 1, r);


// Rodada 5: contabilidade ----------------------------------------------------------------
for (const t of ["accounts", "cost_centers", "payables", "budgets", "partners", "partner_moves"]) {
  r = await as("anon", null, `select * from ${t}`);
  check(`anon não lê ${t}`, !r.ok, r);
  r = await as("authenticated", ESTRANHO, `select * from ${t}`);
  check(`fora da equipe vê 0 linhas em ${t}`, r.ok && r.rows.length === 0, r);
}
r = await as("authenticated", MEMBRO, "select * from accounts");
check("membro vê o plano de contas (37 contas)", r.ok && r.rows.length === 37, r.ok ? r.rows.length : r);
r = await as("authenticated", MEMBRO, "select * from cost_centers");
check("membro vê os 5 centros de custo", r.ok && r.rows.length === 5, r.ok ? r.rows.length : r);
r = await as("authenticated", ESTRANHO, "insert into partners (nome) values ('Invasor')");
check("fora da equipe não cria sócio", !r.ok, r);

await db.exec("reset role;");
const conta = (await db.query("select id from accounts where codigo = '6.1.04'")).rows[0].id;
const sociaId = (await db.query("insert into partners (nome, participacao) values ('Sócia Teste', 50) returning id")).rows[0].id;
r = await as("authenticated", MEMBRO, `insert into payables (fornecedor, account_id, vencimento, competencia, valor) values ('Host', '${conta}', current_date, date_trunc('month', current_date)::date, 89.9)`);
check("membro lança conta a pagar", r.ok, r);
r = await as("authenticated", MEMBRO, `insert into payables (fornecedor, account_id, vencimento, competencia, valor) values ('Host', '${conta}', current_date, current_date, 0)`);
check("conta a pagar com valor zero é recusada", !r.ok, r);
r = await as("authenticated", MEMBRO, `update payables set status = 'pago' where fornecedor = 'Host'`);
check("conta paga exige data de pagamento", !r.ok, r);
r = await as("authenticated", MEMBRO, `update payables set status = 'pago', pago_em = current_date where fornecedor = 'Host'`);
check("membro dá baixa na conta a pagar", r.ok && r.affected === 1, r);
r = await as("authenticated", MEMBRO, `delete from accounts where id = '${conta}'`);
check("conta do plano em uso não pode ser excluída", !r.ok, r);
r = await as("authenticated", MEMBRO, `insert into budgets (mes, account_id, orcado) values ('2026-11-15', '${conta}', 100)`);
check("orçamento exige o dia 1 do mês", !r.ok, r);
r = await as("authenticated", MEMBRO, `insert into budgets (mes, account_id, orcado) values ('2026-11-01', '${conta}', 100)`);
check("membro define meta do mês", r.ok, r);
r = await as("authenticated", MEMBRO, `insert into budgets (mes, account_id, orcado) values ('2026-11-01', '${conta}', 200)`);
check("meta duplicada (mesmo mês, conta e centro) é recusada", !r.ok, r);
r = await as("authenticated", MEMBRO, `insert into partner_moves (partner_id, data, tipo, valor) values ('${sociaId}', current_date, 'aporte', 500)`);
check("membro registra aporte de sócio", r.ok, r);
r = await as("authenticated", MEMBRO, `insert into partner_moves (partner_id, data, tipo, valor) values ('${sociaId}', current_date, 'presente', 500)`);
check("tipo de movimentação inválido é recusado", !r.ok, r);
r = await as("authenticated", MEMBRO, `delete from partners where id = '${sociaId}'`);
check("sócio com movimentações não pode ser excluído", !r.ok, r);
r = await as("authenticated", MEMBRO, `update clients set situacao = 'vip' where id = '${cli}'`);
check("situação do cliente só aceita ativo, prospect ou inativo", !r.ok, r);
r = await as("authenticated", MEMBRO, `update clients set situacao = 'inativo', cpf_cnpj = '12.345.678/0001-90' where id = '${cli}'`);
check("membro salva CPF/CNPJ e situação do cliente", r.ok && r.affected === 1, r);

console.log(fails ? `\n${fails} FALHA(S)` : "\nTODOS OS TESTES DE RLS PASSARAM");
process.exit(fails ? 1 : 0);
