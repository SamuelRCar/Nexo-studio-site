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

// Mensalidade ---------------------------------------------------------------------

/** Vencimento no mês "AAAA-MM" para o dia escolhido; dia 31 em mês curto cai no último dia. */
export function vencimentoNoMes(ym: string, dia: number) {
  const [y, m] = ym.split("-").map(Number);
  const ultimo = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${ym}-${String(Math.min(Math.max(dia, 1), ultimo)).padStart(2, "0")}`;
}

/** Próxima data de cobrança da mensalidade, a partir de hoje (inclusive). */
export function proximaMensalidade(dia: number, hoje: string) {
  const ym = hoje.slice(0, 7);
  const neste = vencimentoNoMes(ym, dia);
  if (neste >= hoje) return neste;
  return vencimentoNoMes(somaMes(ym, 1), dia);
}

// Gráficos --------------------------------------------------------------------------

type Linha = { status: string; vencimento: string; valor: number | string; pago_em?: string | null };
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function somaMes(ym: string, n: number) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}
export const rotuloMes = (ym: string) => `${MESES[Number(ym.slice(5, 7)) - 1]}/${ym.slice(2, 4)}`;

/** Recebido por mês (passado e atual) e previsto (cobranças pendentes, do mês atual em diante). */
export function serieMensal(lista: Linha[], hoje: string, passados = 11, futuros = 3) {
  const atual = hoje.slice(0, 7);
  const pontos = Array.from({ length: passados + 1 + futuros }, (_, i) => {
    const mes = somaMes(atual, i - passados);
    return { mes, rotulo: rotuloMes(mes), recebido: 0, previsto: 0 };
  });
  const idx = new Map(pontos.map((p) => [p.mes, p]));
  for (const c of lista) {
    const v = Number(c.valor) || 0;
    if (c.status === "pago" && c.pago_em) {
      const p = idx.get(c.pago_em.slice(0, 7));
      if (p) p.recebido += v;
    } else if (c.status === "pendente") {
      // atrasadas contam como previstas no mês atual
      const p = idx.get(c.vencimento < `${atual}-01` ? atual : c.vencimento.slice(0, 7));
      if (p) p.previsto += v;
    }
  }
  return pontos;
}

/** Soma por grupo (serviço, cliente…). `recebido` = pagas; `aReceber` = pendentes. */
export function agrupar<T extends Linha>(lista: T[], chave: (c: T) => string | null | undefined) {
  const m = new Map<string, { nome: string; recebido: number; aReceber: number }>();
  for (const c of lista) {
    if (c.status === "cancelado") continue;
    const nome = chave(c) || "Sem classificação";
    const g = m.get(nome) ?? { nome, recebido: 0, aReceber: 0 };
    const v = Number(c.valor) || 0;
    if (c.status === "pago") g.recebido += v;
    else g.aReceber += v;
    m.set(nome, g);
  }
  return [...m.values()].sort((a, b) => b.recebido + b.aReceber - (a.recebido + a.aReceber));
}
