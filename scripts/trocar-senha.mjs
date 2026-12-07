// Define uma senha nova para um usuário do painel. Rode você mesmo, na pasta web:
//   node scripts/trocar-senha.mjs seu@email.com
// A senha é digitada escondida e não é gravada em lugar nenhum.
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Informe o e-mail: node scripts/trocar-senha.mjs seu@email.com");
  process.exit(1);
}

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);

let escondido = false;
const saida = new Writable({
  write(parte, _enc, pronto) {
    if (!escondido) process.stdout.write(parte);
    pronto();
  },
});
const rl = createInterface({ input: process.stdin, output: saida, terminal: true });
const perguntar = (texto) =>
  new Promise((resolve) => {
    escondido = false;
    rl.question(texto, (r) => {
      process.stdout.write("\n");
      resolve(r);
    });
    escondido = true;
  });

const senha = await perguntar("Senha nova (mínimo 10 caracteres): ");
const repetida = await perguntar("Repita a senha: ");
rl.close();

if (senha.length < 10) {
  console.error("Muito curta. Nada foi alterado.");
  process.exit(1);
}
if (senha !== repetida) {
  console.error("As duas não são iguais. Nada foi alterado.");
  process.exit(1);
}

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data, error } = await db.auth.admin.listUsers();
if (error) {
  console.error("Não consegui listar os usuários:", error.message);
  process.exit(1);
}
const usuario = data.users.find((u) => u.email?.toLowerCase() === email);
if (!usuario) {
  console.error("Nenhum usuário com esse e-mail.");
  process.exit(1);
}
const r = await db.auth.admin.updateUserById(usuario.id, { password: senha });
console.log(r.error ? `Falhou: ${r.error.message}` : "Senha trocada. Já pode entrar no painel.");
