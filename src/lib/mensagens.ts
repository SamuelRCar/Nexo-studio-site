// Modelos de mensagem: variáveis {nome}, {valor}… preenchidas com os dados do cliente e da cobrança.
import type { Situacao } from "./financeiro";

export const VARIAVEIS = ["nome", "empresa", "valor", "vencimento", "descricao", "projeto", "link_site", "pix", "dias_atraso"] as const;
export type Variavel = (typeof VARIAVEIS)[number];
export type Vars = Partial<Record<Variavel, string>>;

export const GATILHOS = {
  em_breve: "Vence em breve",
  hoje: "Vence hoje",
  atrasada: "Atrasada (primeiro aviso)",
  atrasada_firme: "Atrasada (cobrança firme)",
  paga: "Pagamento recebido",
} as const;
export type Gatilho = keyof typeof GATILHOS;

export const CATEGORIAS = { cobranca: "Cobrança", pagamento: "Pagamento", relacionamento: "Relacionamento", outro: "Outro" } as const;

const DIAS_FIRME = 15;

/** Preenche as variáveis. As que não têm valor ficam como {nome} para a pessoa notar e completar. */
export function preencher(texto: string, vars: Vars) {
  return texto.replace(/\{(\w+)\}/g, (m, k: string) => (vars[k as Variavel]?.trim() ? vars[k as Variavel]! : m));
}

/** Variáveis que continuam sem valor depois de preencher. */
export function faltando(texto: string, vars: Vars) {
  const achadas = [...texto.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  return [...new Set(achadas.filter((k) => !vars[k as Variavel]?.trim()))];
}

export function gatilhoDaSituacao(s: Situacao): Gatilho | null {
  switch (s.tipo) {
    case "atrasada": return s.dias >= DIAS_FIRME ? "atrasada_firme" : "atrasada";
    case "hoje": return "hoje";
    case "em_breve":
    case "a_vencer": return "em_breve";
    case "paga": return "paga";
    default: return null;
  }
}

export function primeiroNome(contato?: string | null, empresa?: string | null) {
  const n = (contato || empresa || "").replace(/\(.*?\)/g, "").trim().split(/\s+/)[0] ?? "";
  return n;
}

/** wa.me com o texto já escrito. Sem número, abre o WhatsApp para escolher o contato. */
export function zapComTexto(numero: string | null | undefined, texto: string) {
  const d = (numero ?? "").replace(/\D/g, "");
  const base = d.length >= 10 ? `https://wa.me/${d.startsWith("55") ? d : `55${d}`}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(texto)}`;
}
