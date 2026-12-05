import { z } from "zod";
import { parseValor } from "@/lib/financeiro";

// Campos de formulário vazios viram null
const opt = (s: z.ZodTypeAny) => z.preprocess((v) => (v === "" || v === undefined ? null : v), s.nullable());
const txt = (max: number) => opt(z.string().trim().max(max, `Use no máximo ${max} caracteres.`));
const data = opt(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."));
const dinheiro = opt(
  z.preprocess(
    (v) => parseValor(v),
    z.number({ invalid_type_error: "Valor inválido." }).nonnegative("Valor não pode ser negativo.").max(10_000_000),
  ),
);
const url = opt(z.string().trim().url("Use um link completo, com https://").max(300).refine((u) => /^https?:\/\//i.test(u), "Use um link http(s)."));

export const FORMAS = { pix: "Pix", cartao: "Cartão", transferencia: "Transferência", dinheiro: "Dinheiro" } as const;
export const TIPOS = { landing: "Site simples", site: "Site", sistema: "Sistema", identidade: "Identidade visual" } as const;
export const STATUS_PROJETO = {
  proposta: "Proposta",
  em_andamento: "Em andamento",
  entregue: "Entregue",
  pausado: "Pausado",
  cancelado: "Cancelado",
} as const;
export const TIPOS_EVENTO = { reuniao: "Reunião", entrega: "Entrega", cobranca: "Cobrança", outro: "Outro" } as const;
export const SITUACAO_CLIENTE = { ativo: "Ativo", prospect: "Prospect", inativo: "Inativo" } as const;
export const STATUS_LEAD = { novo: "Novo", em_conversa: "Em conversa", virou_cliente: "Virou cliente", perdido: "Perdido" } as const;

const keys = <T extends Record<string, string>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

export const clienteSchema = z.object({
  empresa: z.string().trim().min(1, "Escreva o nome da empresa.").max(120),
  contato_nome: txt(120),
  whatsapp: txt(20),
  email: opt(z.string().trim().toLowerCase().email("E-mail inválido.").max(160)),
  instagram: txt(60),
  cidade: txt(80),
  notas: txt(4000),
  cpf_cnpj: txt(20),
  situacao: z.enum(["ativo", "prospect", "inativo"]).default("ativo"),
  link_site: url,
  link_crm: url,
  mensalidade_valor: dinheiro,
  mensalidade_dia: opt(z.coerce.number().int("Use um dia inteiro.").min(1, "O dia vai de 1 a 31.").max(31, "O dia vai de 1 a 31.")),
  mensalidade_ativa: z.preprocess((v) => v === "on" || v === true, z.boolean()),
}).refine((c) => !c.mensalidade_ativa || (c.mensalidade_valor != null && c.mensalidade_dia != null), {
  message: "Para ativar a mensalidade, informe o valor e o dia da cobrança.",
  path: ["mensalidade_valor"],
});

export const CATEGORIAS_MODELO = { cobranca: "Cobrança", pagamento: "Pagamento", relacionamento: "Relacionamento", outro: "Outro" } as const;
export const GATILHOS_MODELO = {
  em_breve: "Vence em breve",
  hoje: "Vence hoje",
  atrasada: "Atrasada (primeiro aviso)",
  atrasada_firme: "Atrasada (cobrança firme)",
  paga: "Pagamento recebido",
} as const;

export const modeloSchema = z.object({
  titulo: z.string().trim().min(1, "Escreva o título.").max(80),
  categoria: z.enum(keys(CATEGORIAS_MODELO)).default("outro"),
  gatilho: opt(z.enum(keys(GATILHOS_MODELO))),
  texto: z.string().trim().min(1, "Escreva a mensagem.").max(1500, "Use no máximo 1500 caracteres."),
});

export const tarefaSchema = z.object({
  project_id: z.string().uuid(),
  titulo: z.string().trim().min(1, "Escreva a tarefa.").max(120),
});

export const projetoSchema = z.object({
  client_id: z.string().uuid("Escolha o cliente."),
  titulo: z.string().trim().min(1, "Escreva o nome do projeto.").max(120),
  tipo: z.enum(keys(TIPOS), { errorMap: () => ({ message: "Escolha o tipo." }) }),
  status: z.enum(keys(STATUS_PROJETO)).default("proposta"),
  valor: dinheiro,
  data_fechamento: data,
  data_entrega: data,
  forma_pagamento: opt(z.enum(keys(FORMAS))),
  parcelas: opt(z.coerce.number().int().min(1).max(48)),
  link_site: url,
  notas: txt(4000),
  mostrar_no_site: z.preprocess((v) => v === "on" || v === true, z.boolean()),
  resumo_publico: txt(200),
  capa_url: opt(z.string().trim().max(300).refine((u) => /^(https:\/\/|\/)/.test(u), "Use um link https:// para a imagem.")),
});

export const cobrancaSchema = z.object({
  project_id: z.string().uuid(),
  descricao: txt(120),
  vencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data de vencimento."),
  valor: z.preprocess(
    (v) => parseValor(v),
    z.number({ invalid_type_error: "Valor inválido." }).positive("Valor precisa ser maior que zero."),
  ),
  forma: opt(z.enum(keys(FORMAS))),
});

export const eventoSchema = z
  .object({
    titulo: z.string().trim().min(1, "Escreva o título.").max(120),
    tipo: z.enum(keys(TIPOS_EVENTO)).default("reuniao"),
    dia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha o dia."),
    hora_inicio: z.string().regex(/^\d{2}:\d{2}$/, "Escolha o horário."),
    hora_fim: opt(z.string().regex(/^\d{2}:\d{2}$/)),
    client_id: opt(z.string().uuid()),
    notas: txt(2000),
  })
  .refine((e) => !e.hora_fim || e.hora_fim >= e.hora_inicio, { message: "O fim precisa ser depois do início.", path: ["hora_fim"] });

export const conviteSchema = z.object({
  nome: z.string().trim().min(2, "Escreva o nome.").max(80),
  email: z.string().trim().toLowerCase().email("E-mail inválido."),
  papel: z.enum(["admin", "membro"]).default("membro"),
});

export function primeiroErro(e: z.ZodError) {
  return e.issues[0]?.message ?? "Confira os campos.";
}

// Contabilidade ------------------------------------------------------------------------------
const mesInput = z.string().regex(/^d{4}-d{2}$/, "Escolha o mês.");
const idOpt = opt(z.string().uuid());

export const DRE_LINHAS = {
  receita: "Receita",
  deducao: "Dedução / tributos",
  custo: "Custo do serviço",
  despesa: "Despesa operacional",
  fin_receita: "Receita financeira",
  fin_despesa: "Despesa financeira",
} as const;

export const pagarSchema = z.object({
  fornecedor: z.string().trim().min(1, "Escreva o fornecedor.").max(120),
  account_id: z.string().uuid("Escolha a conta."),
  cost_center_id: idOpt,
  descricao: txt(160),
  emissao: data,
  vencimento: z.string().regex(/^d{4}-d{2}-d{2}$/, "Escolha o vencimento."),
  competencia: opt(mesInput),
  valor: z.preprocess((v) => parseValor(v), z.number({ invalid_type_error: "Valor inválido." }).positive("Valor precisa ser maior que zero.").max(10_000_000)),
  forma: opt(z.enum(keys(FORMAS))),
  repetir: opt(z.coerce.number().int().min(1, "Use de 1 a 36 meses.").max(36, "Use de 1 a 36 meses.")),
});

export const contaSchema = z.object({
  codigo: z.string().trim().min(1, "Escreva o código.").max(20),
  nome: z.string().trim().min(1, "Escreva o nome da conta.").max(120),
  grupo: z.string().trim().min(1, "Escreva o grupo.").max(60),
  natureza: z.enum(["Devedora", "Credora"]),
  dre_linha: opt(z.enum(keys(DRE_LINHAS))),
  obs: txt(300),
});

export const centroSchema = z.object({
  codigo: z.string().trim().min(1, "Escreva o código.").max(20),
  nome: z.string().trim().min(1, "Escreva o nome.").max(80),
  responsavel: txt(80),
  orcamento_mensal: z.preprocess((v) => (v === "" || v == null ? 0 : parseValor(v)), z.number({ invalid_type_error: "Valor inválido." }).nonnegative().max(10_000_000)),
  obs: txt(300),
});

export const orcamentoSchema = z.object({
  mes: mesInput,
  account_id: z.string().uuid("Escolha a conta."),
  cost_center_id: idOpt,
  orcado: z.preprocess((v) => parseValor(v), z.number({ invalid_type_error: "Valor inválido." }).nonnegative("Valor não pode ser negativo.").max(10_000_000)),
  repetir: opt(z.coerce.number().int().min(1, "Use de 1 a 12 meses.").max(12, "Use de 1 a 12 meses.")),
});

export const socioSchema = z.object({
  nome: z.string().trim().min(1, "Escreva o nome.").max(80),
  participacao: z.preprocess((v) => (v === "" || v == null ? 0 : parseValor(v)), z.number({ invalid_type_error: "Percentual inválido." }).min(0).max(100, "O percentual vai até 100.")),
});

export const TIPOS_MOV_SOCIO = {
  aporte: "Aporte de capital",
  emprestimo: "Empréstimo à empresa",
  devolucao: "Devolução de empréstimo",
  prolabore: "Pró-labore",
  distribuicao: "Distribuição de lucros",
  reembolso: "Reembolso",
} as const;

export const movSocioSchema = z.object({
  partner_id: z.string().uuid("Escolha o sócio."),
  data,
  tipo: z.enum(keys(TIPOS_MOV_SOCIO), { errorMap: () => ({ message: "Escolha o tipo." }) }),
  descricao: txt(160),
  valor: z.preprocess((v) => parseValor(v), z.number({ invalid_type_error: "Valor inválido." }).positive("Valor precisa ser maior que zero.").max(10_000_000)),
  documento: txt(80),
  aprovado_por: txt(80),
}).refine((m) => m.data != null, { message: "Escolha a data.", path: ["data"] });

export const CONFIG_CHAVES = ["nome_fantasia", "razao_social", "cnpj", "natureza_juridica", "regime", "exercicio", "saldo_inicial", "meta_mrr", "reserva_meses"] as const;
export const configSchema = z.object({
  nome_fantasia: txt(120),
  razao_social: txt(160),
  cnpj: txt(20),
  natureza_juridica: txt(120),
  regime: txt(120),
  exercicio: opt(z.coerce.number().int().min(2020).max(2100)),
  saldo_inicial: z.preprocess((v) => (v === "" || v == null ? 0 : parseValor(v)), z.number({ invalid_type_error: "Saldo inválido." }).min(-10_000_000).max(10_000_000)),
  meta_mrr: z.preprocess((v) => (v === "" || v == null ? 0 : parseValor(v)), z.number({ invalid_type_error: "Meta inválida." }).nonnegative().max(10_000_000)),
  reserva_meses: opt(z.coerce.number().int().min(0).max(36)),
});
