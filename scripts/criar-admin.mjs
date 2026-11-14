// Cria (ou redefine a senha de) um administrador do painel. Uso: npm run criar-admin
// A senha é digitada aqui no terminal (oculta) e nunca é gravada em arquivo.
import readline from "node:readline";
import { createClient } from "@supabase/supabase-js";
import { carregarEnv, papelDaChave, ok, falha } from "./_env.mjs";

const { env, existe } = carregarEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const servico = env.SUPABASE_SERVICE_ROLE_KEY;
if (!existe || !url || !servico || papelDaChave(servico) !== "service_role") {
  falha("Falta configurar o .env.local (URL e service_role). Rode: npm run doctor");
  process.exit(1);
}

function perguntar(texto, { oculto = false } = {}) {
  return new Promise((resolver) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (oculto) {
      // não ecoa o que é digitado: troca cada caractere por *
      rl._writeToOutput = (s) => rl.output.write(s.includes(texto) ? s : s.replace(/[^\r\n]/g, "*"));
    }
    rl.question(texto, (r) => {
      rl.close();
      if (oculto) process.stdout.write("\n");
      resolver(r.trim());
    });
  });
}

const [, , emailArg, nomeArg] = process.argv;
console.log("\nNEXO · criar administrador do painel\n");
const email = (emailArg || (await perguntar("E-mail: "))).toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  falha("E-mail inválido.");
  process.exit(1);
}
const nome = nomeArg || (await perguntar("Nome (como aparece no painel): "));
if (nome.length < 2) {
  falha("Escreva o nome.");
  process.exit(1);
}
const senha = await perguntar("Senha (mínimo 10 caracteres): ", { oculto: true });
const repete = await perguntar("Repita a senha: ", { oculto: true });
if (senha.length < 10) {
  falha("A senha precisa ter pelo menos 10 caracteres.");
  process.exit(1);
}
if (senha !== repete) {
  falha("As duas senhas não batem.");
  process.exit(1);
}

const db = createClient(url, servico, { auth: { persistSession: false, autoRefreshToken: false } });

let userId;
const { data: criado, error: eCriar } = await db.auth.admin.createUser({ email, password: senha, email_confirm: true });
if (criado?.user) {
  userId = criado.user.id;
  ok("Usuário criado");
} else if (/already|registered|exists/i.test(eCriar?.message ?? "")) {
  // já existe: localiza o usuário e redefine a senha
  let achado = null;
  for (let pagina = 1; pagina <= 20 && !achado; pagina++) {
    const { data } = await db.auth.admin.listUsers({ page: pagina, perPage: 200 });
    achado = data?.users.find((u) => u.email?.toLowerCase() === email) ?? null;
    if (!data || data.users.length < 200) break;
  }
  if (!achado) {
    falha("Esse e-mail já existe, mas não consegui localizá-lo.");
    process.exit(1);
  }
  const { error: eSenha } = await db.auth.admin.updateUserById(achado.id, { password: senha, email_confirm: true });
  if (eSenha) {
    falha(`Não consegui atualizar a senha: ${eSenha.message}`);
    process.exit(1);
  }
  userId = achado.id;
  ok("Usuário já existia: senha redefinida");
} else {
  falha(`Não consegui criar o usuário: ${eCriar?.message ?? "erro desconhecido"}`);
  process.exit(1);
}

const { error: eEquipe } = await db.from("team_members").upsert({ user_id: userId, nome, papel: "admin" }, { onConflict: "user_id" });
if (eEquipe) {
  falha(`Usuário criado, mas não entrou na equipe: ${eEquipe.message}`);
  console.log("      → As tabelas existem? Rode supabase/migrations/0001_crm.sql e tente de novo.");
  process.exit(1);
}
ok(`${nome} agora é administrador`);
console.log("\nPronto. Abra /entrar e use este e-mail e a senha que você acabou de digitar.\n");
