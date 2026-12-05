import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Cobr, CliInd, Mov, Pag } from "@/lib/contabil";
import { parseValor } from "@/lib/financeiro";

export type Configuracoes = {
  nome_fantasia: string; razao_social: string; cnpj: string; natureza_juridica: string; regime: string;
  exercicio: number; saldo_inicial: number; meta_mrr: number; reserva_meses: number;
};

const PADRAO: Configuracoes = {
  nome_fantasia: "NEXO", razao_social: "", cnpj: "", natureza_juridica: "", regime: "",
  exercicio: new Date().getFullYear(), saldo_inicial: 0, meta_mrr: 0, reserva_meses: 3,
};

export async function carregarConfig(db: SupabaseClient): Promise<Configuracoes> {
  const { data } = await db.from("app_settings").select("chave, valor");
  const m = new Map((data ?? []).map((r) => [r.chave as string, r.valor as string]));
  const num = (k: string, d: number) => {
    const v = parseValor(m.get(k));
    return Number.isFinite(v) ? v : d;
  };
  return {
    nome_fantasia: m.get("nome_fantasia") ?? PADRAO.nome_fantasia,
    razao_social: m.get("razao_social") ?? "",
    cnpj: m.get("cnpj") ?? "",
    natureza_juridica: m.get("natureza_juridica") ?? "",
    regime: m.get("regime") ?? "",
    exercicio: num("exercicio", PADRAO.exercicio),
    saldo_inicial: num("saldo_inicial", 0),
    meta_mrr: num("meta_mrr", 0),
    reserva_meses: num("reserva_meses", 3),
  };
}

type CobrBanco = {
  valor: string | number; status: string; vencimento: string; pago_em: string | null; mensalidade_ref: string | null;
  projects: { tipo: string } | null;
};
type PagBanco = {
  id: string; fornecedor: string; descricao: string | null; vencimento: string; competencia: string; valor: string | number;
  status: string; pago_em: string | null; cost_center_id: string | null; emissao: string | null; forma: string | null; account_id: string;
  accounts: { codigo: string; nome: string; dre_linha: string | null } | null;
  cost_centers: { nome: string } | null;
};
export type PagarLinha = PagBanco;

/** Tudo que a contabilidade calcula: cobranças, contas a pagar, movimentos dos sócios, clientes e configurações. */
export async function carregarContabilidade(db: SupabaseClient) {
  const [cobs, pags, movs, clientes, config] = await Promise.all([
    db.from("charges").select("valor, status, vencimento, pago_em, mensalidade_ref, projects(tipo)").limit(10000).returns<CobrBanco[]>(),
    db
      .from("payables")
      .select("id, fornecedor, descricao, vencimento, competencia, valor, status, pago_em, cost_center_id, emissao, forma, account_id, accounts(codigo, nome, dre_linha), cost_centers(nome)")
      .order("vencimento")
      .limit(10000)
      .returns<PagBanco[]>(),
    db.from("partner_moves").select("data, tipo, valor").limit(10000),
    db.from("clients").select("situacao, mensalidade_ativa, mensalidade_valor").limit(10000).returns<CliInd[]>(),
    carregarConfig(db),
  ]);

  const cobr: Cobr[] = (cobs.data ?? []).map((c) => ({
    valor: c.valor, status: c.status, vencimento: c.vencimento, pago_em: c.pago_em,
    tipo: c.projects?.tipo ?? null, mensalidade: !!c.mensalidade_ref,
  }));
  const pagLinhas = pags.data ?? [];
  const pag: Pag[] = pagLinhas.map((p) => ({
    valor: p.valor, status: p.status, vencimento: p.vencimento, pago_em: p.pago_em, competencia: p.competencia,
    dre_linha: p.accounts?.dre_linha ?? null, account_codigo: p.accounts?.codigo ?? "", cost_center_id: p.cost_center_id,
  }));
  return { cobr, pag, pagLinhas, movs: (movs.data ?? []) as Mov[], clientes: clientes.data ?? [], config };
}
