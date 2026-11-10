// Regras de cobrança. Datas em ISO "YYYY-MM-DD" (fuso de Brasília decidido por quem chama).

export type StatusCobranca = "pendente" | "pago" | "cancelado";
export type Situacao =
  | { tipo: "atrasada"; dias: number }
  | { tipo: "hoje"; dias: 0 }
  | { tipo: "em_breve"; dias: number }
  | { tipo: "a_vencer"; dias: number }
  | { tipo: "paga" }
  | { tipo: "cancelada" };

const DIA = 86_400_000;
const JANELA_EM_BREVE = 7;

export function diasEntre(de: string, ate: string) {
  return Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / DIA);
}

export function hojeISO(tz = "America/Sao_Paulo") {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
}

export function situacaoCobranca(c: { status: string; vencimento: string }, hoje: string): Situacao {
  if (c.status === "pago") return { tipo: "paga" };
  if (c.status === "cancelado") return { tipo: "cancelada" };
  const d = diasEntre(hoje, c.vencimento);
  if (d < 0) return { tipo: "atrasada", dias: -d };
  if (d === 0) return { tipo: "hoje", dias: 0 };
  if (d <= JANELA_EM_BREVE) return { tipo: "em_breve", dias: d };
  return { tipo: "a_vencer", dias: d };
}

type CobrancaResumo = { status: string; vencimento: string; valor: number | string; pago_em?: string | null };

export function resumoCobrancas(lista: CobrancaResumo[], hoje: string) {
  const mes = hoje.slice(0, 7);
  let atrasado = 0, qtdAtrasadas = 0, aReceberMes = 0, recebidoMes = 0;
  for (const c of lista) {
    const v = Number(c.valor) || 0;
    const s = situacaoCobranca(c, hoje);
    if (s.tipo === "atrasada") {
      atrasado += v;
      qtdAtrasadas++;
    } else if (c.status === "pendente" && c.vencimento.startsWith(mes)) {
      aReceberMes += v;
    } else if (c.status === "pago" && c.pago_em?.startsWith(mes)) {
      recebidoMes += v;
    }
  }
  return { atrasado, qtdAtrasadas, aReceberMes, recebidoMes };
}

export const brl = (v: number | string | null | undefined) =>
  (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const dataBR = (iso: string | null | undefined) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "—";

export function rotuloSituacao(s: Situacao) {
  switch (s.tipo) {
    case "atrasada": return `Atrasada há ${s.dias} ${s.dias === 1 ? "dia" : "dias"}`;
    case "hoje": return "Vence hoje";
    case "em_breve": return `Vence em ${s.dias} ${s.dias === 1 ? "dia" : "dias"}`;
    case "a_vencer": return "A vencer";
    case "paga": return "Paga";
    case "cancelada": return "Cancelada";
  }
}

/** Aceita "1.497,50", "1497,5", "1497.50" e números. Retorna NaN se inválido. */
export function parseValor(v: unknown): number {
  if (typeof v === "number") return v;
  const s = String(v ?? "").trim().replace(/^R\$\s*/, "");
  if (!s) return NaN;
  if (s.includes(",")) return Number(s.replace(/\./g, "").replace(",", "."));
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, "")); // "1.497"
  return Number(s);
}
