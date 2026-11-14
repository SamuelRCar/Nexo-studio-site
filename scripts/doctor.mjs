// Diagnóstico do login do painel. Uso: npm run doctor
// Diz exatamente o que falta para entrar em /entrar. Nunca imprime chaves.
import { createClient } from "@supabase/supabase-js";
import { carregarEnv, papelDaChave, arquivoEnv, ok, falha, aviso } from "./_env.mjs";

const { env, existe } = carregarEnv();
let problemas = 0;
const erro = (t, dica) => {
  problemas++;
  falha(t);
  if (dica) console.log(`      → ${dica}`);
};

console.log("\nNEXO · diagnóstico do painel\n");

console.log("1. Arquivo de configuração");
if (!existe) {
  erro(`Não existe ${arquivoEnv}`, "Copie .env.example para .env.local e preencha.");
  console.log("");
  process.exit(1);
}
ok(".env.local encontrado");

console.log("\n2. Variáveis");
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const servico = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url) erro("NEXT_PUBLIC_SUPABASE_URL vazia", "Supabase → Project Settings → API → Project URL");
else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) erro("NEXT_PUBLIC_SUPABASE_URL não parece uma URL do Supabase", "Deve ser algo como https://abcdefgh.supabase.co");
else ok("URL do projeto");

if (!anon) erro("NEXT_PUBLIC_SUPABASE_ANON_KEY vazia", "Project Settings → API → anon public");
else if (papelDaChave(anon) !== "anon") erro("A chave anon não é uma chave pública (anon)", "Você pode ter colado a service_role aqui. A anon é a que diz 'public'.");
else ok("Chave anon");

if (!servico) erro("SUPABASE_SERVICE_ROLE_KEY vazia", "Project Settings → API → service_role (secreta). Cole só no .env.local.");
else if (papelDaChave(servico) !== "service_role") erro("A chave service_role não é de serviço", "Você pode ter colado a anon aqui.");
else ok("Chave service_role");

if (!env.LEAD_IP_SALT) aviso("LEAD_IP_SALT vazio (use um texto aleatório longo)");
else ok("LEAD_IP_SALT");

if (problemas > 0) {
  console.log(`\n${problemas} problema(s). Corrija o .env.local e rode de novo: npm run doctor\n`);
  process.exit(1);
}

console.log("\n3. Conexão com o Supabase");
try {
  const r = await fetch(`${url.replace(/\/$/, "")}/auth/v1/health`, { headers: { apikey: anon } });
  if (r.ok) ok("O projeto responde");
  else erro(`O Supabase respondeu ${r.status}`, "Confira a URL e a chave anon. Projeto pausado também causa isso (o plano grátis pausa após 1 semana sem uso).");
} catch {
  erro("Não consegui falar com o Supabase", "Sem internet, ou a URL está errada.");
}
if (problemas > 0) process.exit(1);

console.log("\n4. Banco de dados");
const db = createClient(url, servico, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: equipe, error: eEquipe } = await db.from("team_members").select("user_id, nome, papel");
if (eEquipe) {
  const faltaTabela = ["PGRST205", "42P01"].includes(eEquipe.code) || /schema cache|does not exist/i.test(eEquipe.message);
  erro(
    faltaTabela ? "As tabelas do CRM ainda não existem" : `Erro ao ler team_members: ${eEquipe.message}`,
    faltaTabela ? "Supabase → SQL Editor → cole e rode o arquivo supabase/migrations/0001_crm.sql" : "Confira se a chave service_role é do mesmo projeto da URL.",
  );
} else {
  ok("Tabelas do CRM criadas");
  const admins = (equipe ?? []).filter((m) => m.papel === "admin");
  if (admins.length === 0) erro("Nenhum administrador cadastrado", "Rode: npm run criar-admin");
  else ok(`${admins.length} administrador(es): ${admins.map((a) => a.nome).join(", ")}`);
}

const { data: portfolio, error: ePort } = await createClient(url, anon, { auth: { persistSession: false } })
  .from("public_portfolio")
  .select("id")
  .limit(1);
if (ePort) aviso("A vitrine pública (public_portfolio) não respondeu: o site usará os exemplos de reserva");
else ok(`Vitrine pública ok (${portfolio.length} projeto(s) marcado(s) por enquanto)`);

console.log(
  problemas
    ? `\n${problemas} problema(s) acima. Resolva e rode de novo: npm run doctor\n`
    : "\n\x1b[32mTudo certo.\x1b[0m Reinicie o servidor (npm run dev) e entre em /entrar.\n",
);
process.exit(problemas ? 1 : 0);
