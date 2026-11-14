// Utilitários dos scripts: lê web/.env.local sem imprimir valores secretos.
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

export const raiz = resolve(import.meta.dirname, "..");
export const arquivoEnv = join(raiz, ".env.local");

export function carregarEnv() {
  const env = {};
  if (!existsSync(arquivoEnv)) return { env, existe: false };
  for (const linha of readFileSync(arquivoEnv, "utf8").split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return { env, existe: true };
}

/** Lê o papel de uma chave JWT do Supabase (anon / service_role). Chaves novas (sb_...) são reconhecidas pelo prefixo. */
export function papelDaChave(chave) {
  if (!chave) return null;
  if (chave.startsWith("sb_publishable_")) return "anon";
  if (chave.startsWith("sb_secret_")) return "service_role";
  try {
    const payload = JSON.parse(Buffer.from(chave.split(".")[1], "base64url").toString("utf8"));
    return payload.role ?? null;
  } catch {
    return null;
  }
}

export const ok = (t) => console.log(`  \x1b[32m✓\x1b[0m ${t}`);
export const falha = (t) => console.log(`  \x1b[31m✗\x1b[0m ${t}`);
export const aviso = (t) => console.log(`  \x1b[33m!\x1b[0m ${t}`);
