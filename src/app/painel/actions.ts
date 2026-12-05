"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { requireMembro } from "@/lib/painel/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { site } from "@/lib/site";
import {
  clienteSchema,
  projetoSchema,
  cobrancaSchema,
  eventoSchema,
  conviteSchema,
  modeloSchema,
  tarefaSchema,
  pagarSchema,
  contaSchema,
  centroSchema,
  orcamentoSchema,
  socioSchema,
  movSocioSchema,
  configSchema,
  CONFIG_CHAVES,
  STATUS_LEAD,
  primeiroErro,
} from "@/lib/painel/schemas";
import { hojeISO, parseValor, somaMes, vencimentoNoMes } from "@/lib/financeiro";
import { datasMensais } from "@/lib/contabil";
import { checklistDoTipo } from "@/lib/painel/checklists";

export type FormState = { ok?: boolean; erro?: string; n?: number };

const uuid = z.string().uuid();
const data = (f: FormData) => Object.fromEntries(f);
const done = (...paths: string[]): FormState => {
  paths.forEach((p) => revalidatePath(p));
  revalidatePath("/painel");
  return { ok: true, n: Date.now() };
};
const falha = (msg = "Não foi possível salvar. Tente de novo.") => ({ erro: msg });

// Clientes ---------------------------------------------------------------------
export async function salvarCliente(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = clienteSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const id = f.get("id");
  if (id) {
    if (!uuid.safeParse(id).success) return falha();
    const { error } = await db.from("clients").update(p.data).eq("id", id);
    if (error) return falha();
    return done("/painel/clientes", `/painel/clientes/${id}`);
  }
  const { data: novo, error } = await db.from("clients").insert(p.data).select("id").single();
  if (error) return falha();
  redirect(`/painel/clientes/${novo.id}`);
}

export async function excluirCliente(f: FormData) {
  const { db } = await requireMembro();
  const id = uuid.parse(f.get("id"));
  await db.from("clients").delete().eq("id", id);
  revalidatePath("/painel/clientes");
  redirect("/painel/clientes");
}

// Projetos ---------------------------------------------------------------------
export async function salvarProjeto(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = projetoSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const id = f.get("id");
  if (id) {
    if (!uuid.safeParse(id).success) return falha();
    const { error } = await db.from("projects").update(p.data).eq("id", id);
    if (error) return falha();
    revalidatePath("/");
    revalidatePath("/portfolio");
    return done("/painel/projetos", `/painel/projetos/${id}`, `/painel/clientes/${p.data.client_id}`);
  }
  const { data: novo, error } = await db.from("projects").insert(p.data).select("id").single();
  if (error) return falha();
  redirect(`/painel/projetos/${novo.id}`);
}

export async function excluirProjeto(f: FormData) {
  const { db } = await requireMembro();
  const id = uuid.parse(f.get("id"));
  const cliente = uuid.parse(f.get("client_id"));
  await db.from("projects").delete().eq("id", id);
  revalidatePath("/painel/projetos");
  redirect(`/painel/clientes/${cliente}`);
}

// Cobranças --------------------------------------------------------------------
export async function criarCobranca(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = cobrancaSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const { error } = await db.from("charges").insert(p.data);
  if (error) return falha();
  return done("/painel/financeiro", `/painel/projetos/${p.data.project_id}`);
}

export async function gerarParcelas(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const s = z
    .object({
      project_id: z.string().uuid(),
      total: z.preprocess((v) => parseValor(v), z.number().positive("Informe o valor total.")),
      parcelas: z.coerce.number().int().min(1).max(48),
      primeiro: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha o primeiro vencimento."),
      forma: z.string().optional(),
    })
    .safeParse(data(f));
  if (!s.success) return { erro: primeiroErro(s.error) };
  const { project_id, total, parcelas, primeiro } = s.data;
  const forma = ["pix", "cartao", "transferencia", "dinheiro"].includes(s.data.forma ?? "") ? s.data.forma : null;
  const base = Math.floor((total / parcelas) * 100) / 100;
  const resto = Math.round((total - base * parcelas) * 100) / 100;
  const [y, m, d] = primeiro.split("-").map(Number);
  const linhas = Array.from({ length: parcelas }, (_, i) => {
    const dt = new Date(Date.UTC(y, m - 1 + i, 1));
    const ultimo = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
    dt.setUTCDate(Math.min(d, ultimo));
    return {
      project_id,
      descricao: `Parcela ${i + 1}/${parcelas}`,
      vencimento: dt.toISOString().slice(0, 10),
      valor: i === parcelas - 1 ? Math.round((base + resto) * 100) / 100 : base,
      forma,
    };
  });
  const { error } = await db.from("charges").insert(linhas);
  if (error) return falha();
  return done("/painel/financeiro", `/painel/projetos/${project_id}`);
}

export async function marcarCobranca(f: FormData) {
  const { db } = await requireMembro();
  const id = uuid.parse(f.get("id"));
  const acao = z.enum(["pagar", "reabrir", "cancelar"]).parse(f.get("acao"));
  const patch =
    acao === "pagar"
      ? { status: "pago", pago_em: hojeISO() }
      : acao === "reabrir"
        ? { status: "pendente", pago_em: null }
        : { status: "cancelado", pago_em: null };
  await db.from("charges").update(patch).eq("id", id);
  revalidatePath("/painel", "layout");
}

export async function excluirCobranca(f: FormData) {
  const { db } = await requireMembro();
  await db.from("charges").delete().eq("id", uuid.parse(f.get("id")));
  revalidatePath("/painel", "layout");
}

// Agenda -----------------------------------------------------------------------
export async function criarEvento(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = eventoSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const { dia, hora_inicio, hora_fim, ...resto } = p.data;
  const tz = "-03:00"; // horário de Brasília
  const { error } = await db.from("events").insert({
    ...resto,
    inicio: `${dia}T${hora_inicio}:00${tz}`,
    fim: hora_fim ? `${dia}T${hora_fim}:00${tz}` : null,
  });
  if (error) return falha();
  return done("/painel/agenda");
}

export async function excluirEvento(f: FormData) {
  const { db } = await requireMembro();
  await db.from("events").delete().eq("id", uuid.parse(f.get("id")));
  revalidatePath("/painel", "layout");
}

// Leads ------------------------------------------------------------------------
export async function mudarStatusLead(f: FormData) {
  const { db } = await requireMembro();
  const id = uuid.parse(f.get("id"));
  const status = z.enum(Object.keys(STATUS_LEAD) as [string, ...string[]]).parse(f.get("status"));
  await db.from("leads").update({ status }).eq("id", id);
  revalidatePath("/painel", "layout");
}

export async function converterLead(f: FormData) {
  const { db } = await requireMembro();
  const id = uuid.parse(f.get("id"));
  const { data: lead } = await db.from("leads").select("*").eq("id", id).single();
  if (!lead) return;
  if (lead.client_id) redirect(`/painel/clientes/${lead.client_id}`);
  const { data: cli, error } = await db
    .from("clients")
    .insert({
      empresa: lead.nome,
      contato_nome: lead.nome,
      whatsapp: lead.whatsapp,
      notas: lead.mensagem ? `Pedido pelo site: ${lead.mensagem}` : "Pedido pelo site.",
    })
    .select("id")
    .single();
  if (error || !cli) return;
  await db.from("leads").update({ status: "virou_cliente", client_id: cli.id }).eq("id", id);
  revalidatePath("/painel", "layout");
  redirect(`/painel/clientes/${cli.id}`);
}

export async function excluirLead(f: FormData) {
  const { db } = await requireMembro();
  await db.from("leads").delete().eq("id", uuid.parse(f.get("id")));
  revalidatePath("/painel", "layout");
}

// Equipe -----------------------------------------------------------------------
export async function convidarMembro(_: FormState, f: FormData): Promise<FormState> {
  const { membro } = await requireMembro();
  if (membro.papel !== "admin") return { erro: "Só administradores convidam pessoas." };
  const p = conviteSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };

  const admin = createAdminClient();
  if (!admin) return { erro: "Falta a chave SUPABASE_SERVICE_ROLE_KEY no servidor." };
  const origin = (await headers()).get("origin") ?? site.url;
  const { data: conv, error } = await admin.auth.admin.inviteUserByEmail(p.data.email, {
    redirectTo: `${origin}/auth/confirm`,
    data: { nome: p.data.nome },
  });
  if (error || !conv.user) {
    return { erro: error?.message?.includes("already") ? "Esse e-mail já tem conta." : "Não foi possível enviar o convite." };
  }
  const { error: e2 } = await admin
    .from("team_members")
    .insert({ user_id: conv.user.id, nome: p.data.nome, papel: p.data.papel });
  if (e2) return { erro: "Convite enviado, mas não consegui adicionar à equipe." };
  return done("/painel/equipe");
}

export async function removerMembro(f: FormData) {
  const { db, membro } = await requireMembro();
  if (membro.papel !== "admin") return;
  const id = uuid.parse(f.get("user_id"));
  if (id === membro.user_id) return;
  // RLS garante: só admin remove e ninguém remove a si mesmo
  await db.from("team_members").delete().eq("user_id", id);
  revalidatePath("/painel/equipe");
}

export async function definirSenha(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const s = z
    .object({ senha: z.string().min(10, "Use pelo menos 10 caracteres.").max(200), confirma: z.string() })
    .refine((v) => v.senha === v.confirma, { message: "As duas senhas não batem.", path: ["confirma"] })
    .safeParse(data(f));
  if (!s.success) return { erro: primeiroErro(s.error) };
  const { error } = await db.auth.updateUser({ password: s.data.senha });
  if (error) return { erro: "Não foi possível salvar a senha. Tente outra." };
  redirect("/painel");
}

// Mensalidade ------------------------------------------------------------------
const nomeMes = (ym: string) => `${ym.slice(5, 7)}/${ym.slice(0, 4)}`;

/** Cria a cobrança da mensalidade do mês para um cliente (ou para todos os ativos, se não vier client_id). */
export async function lancarMensalidades(f: FormData) {
  const { db } = await requireMembro();
  const ym = hojeISO().slice(0, 7);
  const um = f.get("client_id");
  let q = db.from("clients").select("id, mensalidade_valor, mensalidade_dia").eq("mensalidade_ativa", true);
  if (um) q = q.eq("id", uuid.parse(um));
  const { data: clientes } = await q;
  const { data: ja } = await db.from("charges").select("client_id").eq("mensalidade_ref", ym);
  const feitos = new Set((ja ?? []).map((c) => c.client_id));
  const linhas = (clientes ?? [])
    .filter((c) => !feitos.has(c.id) && Number(c.mensalidade_valor) > 0 && c.mensalidade_dia)
    .map((c) => ({
      client_id: c.id,
      descricao: `Mensalidade ${nomeMes(ym)}`,
      vencimento: vencimentoNoMes(ym, c.mensalidade_dia as number),
      valor: Number(c.mensalidade_valor),
      mensalidade_ref: ym,
    }));
  if (linhas.length) await db.from("charges").insert(linhas);
  revalidatePath("/painel", "layout");
}

// Mensagens --------------------------------------------------------------------
export async function salvarModelo(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = modeloSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const id = f.get("id");
  if (id) {
    if (!uuid.safeParse(id).success) return falha();
    const { error } = await db.from("message_templates").update(p.data).eq("id", id);
    if (error) return falha();
  } else {
    const { error } = await db.from("message_templates").insert({ ...p.data, ordem: 200 });
    if (error) return falha();
  }
  return done("/painel/financeiro/mensagens");
}

export async function excluirModelo(f: FormData) {
  const { db } = await requireMembro();
  await db.from("message_templates").delete().eq("id", uuid.parse(f.get("id")));
  revalidatePath("/painel/financeiro/mensagens");
}

export async function salvarPix(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const s = z.object({ pix: z.string().trim().max(200, "Use no máximo 200 caracteres.") }).safeParse(data(f));
  if (!s.success) return { erro: primeiroErro(s.error) };
  const { error } = s.data.pix
    ? await db.from("app_settings").upsert({ chave: "pix", valor: s.data.pix })
    : await db.from("app_settings").delete().eq("chave", "pix");
  if (error) return falha();
  return done("/painel/financeiro/mensagens");
}

// Projetos: andamento e checklist ------------------------------------------------
export async function mudarStatusProjeto(f: FormData) {
  const { db } = await requireMembro();
  const id = uuid.parse(f.get("id"));
  const status = z.enum(["proposta", "em_andamento", "entregue", "pausado", "cancelado"]).parse(f.get("status"));
  await db.from("projects").update({ status }).eq("id", id);
  revalidatePath("/");
  revalidatePath("/portfolio");
  revalidatePath("/painel", "layout");
}

export async function criarTarefa(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = tarefaSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const { count } = await db.from("project_tasks").select("id", { count: "exact", head: true }).eq("project_id", p.data.project_id);
  const { error } = await db.from("project_tasks").insert({ ...p.data, ordem: (count ?? 0) + 1 });
  if (error) return falha();
  return done(`/painel/projetos/${p.data.project_id}`, "/painel/projetos");
}

export async function aplicarChecklist(f: FormData) {
  const { db } = await requireMembro();
  const id = uuid.parse(f.get("project_id"));
  const { data: proj } = await db.from("projects").select("tipo").eq("id", id).single();
  if (!proj) return;
  const { count } = await db.from("project_tasks").select("id", { count: "exact", head: true }).eq("project_id", id);
  if (count) return; // só em projeto sem tarefas, para não duplicar
  await db.from("project_tasks").insert(checklistDoTipo(proj.tipo).map((titulo, i) => ({ project_id: id, titulo, ordem: i + 1 })));
  revalidatePath(`/painel/projetos/${id}`);
  revalidatePath("/painel/projetos");
}

export async function alternarTarefa(f: FormData) {
  const { db } = await requireMembro();
  const id = uuid.parse(f.get("id"));
  const feito = f.get("feito") === "true";
  const { data: t } = await db.from("project_tasks").update({ feito }).eq("id", id).select("project_id").single();
  if (t) revalidatePath(`/painel/projetos/${t.project_id}`);
  revalidatePath("/painel/projetos");
}

export async function excluirTarefa(f: FormData) {
  const { db } = await requireMembro();
  const { data: t } = await db.from("project_tasks").delete().eq("id", uuid.parse(f.get("id"))).select("project_id").single();
  if (t) revalidatePath(`/painel/projetos/${t.project_id}`);
  revalidatePath("/painel/projetos");
}

// Contabilidade ---------------------------------------------------------------------
const CONTAB = "/painel/contabilidade";
const feito = (...p: string[]) => done(CONTAB, ...p.map((x) => `${CONTAB}/${x}`));
const mesDia1 = (ym: string) => `${ym}-01`;

export async function salvarPagar(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = pagarSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const { repetir, competencia, ...base } = p.data;
  const comp = competencia ?? p.data.vencimento.slice(0, 7);
  const vezes = repetir ?? 1;
  const venc = datasMensais(p.data.vencimento, vezes);
  const linhas = venc.map((vencimento, i) => ({
    ...base,
    vencimento,
    competencia: mesDia1(somaMes(comp, i)),
    descricao: vezes > 1 ? `${base.descricao ?? base.fornecedor} (${i + 1}/${vezes})` : base.descricao,
  }));
  const { error } = await db.from("payables").insert(linhas);
  if (error) return falha();
  return feito("pagar");
}

export async function marcarPagar(f: FormData) {
  const { db } = await requireMembro();
  const id = uuid.parse(f.get("id"));
  const acao = z.enum(["pagar", "reabrir", "cancelar"]).parse(f.get("acao"));
  const patch =
    acao === "pagar" ? { status: "pago", pago_em: hojeISO() } : acao === "reabrir" ? { status: "pendente", pago_em: null } : { status: "cancelado", pago_em: null };
  await db.from("payables").update(patch).eq("id", id);
  revalidatePath(CONTAB, "layout");
}

export async function excluirPagar(f: FormData) {
  const { db } = await requireMembro();
  await db.from("payables").delete().eq("id", uuid.parse(f.get("id")));
  revalidatePath(CONTAB, "layout");
}

export async function salvarConta(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = contaSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const id = f.get("id");
  const { error } = id && uuid.safeParse(id).success ? await db.from("accounts").update(p.data).eq("id", id) : await db.from("accounts").insert({ ...p.data, ordem: 2000 });
  if (error) return { erro: error.code === "23505" ? "Já existe uma conta com esse código." : "Não foi possível salvar. Tente de novo." };
  return feito("cadastros");
}

export async function excluirConta(f: FormData) {
  const { db } = await requireMembro();
  // contas já usadas em contas a pagar são protegidas pelo banco (restrict) e simplesmente não saem
  await db.from("accounts").delete().eq("id", uuid.parse(f.get("id")));
  revalidatePath(CONTAB, "layout");
}

export async function salvarCentro(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = centroSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const id = f.get("id");
  const { error } = id && uuid.safeParse(id).success ? await db.from("cost_centers").update(p.data).eq("id", id) : await db.from("cost_centers").insert(p.data);
  if (error) return { erro: error.code === "23505" ? "Já existe um centro com esse código." : "Não foi possível salvar. Tente de novo." };
  return feito("cadastros");
}

export async function excluirCentro(f: FormData) {
  const { db } = await requireMembro();
  await db.from("cost_centers").delete().eq("id", uuid.parse(f.get("id")));
  revalidatePath(CONTAB, "layout");
}

export async function salvarOrcamento(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = orcamentoSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const vezes = p.data.repetir ?? 1;
  const linhas = Array.from({ length: vezes }, (_, i) => ({
    mes: mesDia1(somaMes(p.data.mes, i)),
    account_id: p.data.account_id,
    cost_center_id: p.data.cost_center_id,
    orcado: p.data.orcado,
  }));
  // meta já existente para o mesmo mês/conta/centro é substituída
  for (const l of linhas) {
    let q = db.from("budgets").delete().eq("mes", l.mes).eq("account_id", l.account_id);
    q = l.cost_center_id ? q.eq("cost_center_id", l.cost_center_id) : q.is("cost_center_id", null);
    await q;
  }
  const { error } = await db.from("budgets").insert(linhas);
  if (error) return falha();
  return feito("orcamento");
}

export async function excluirOrcamento(f: FormData) {
  const { db } = await requireMembro();
  await db.from("budgets").delete().eq("id", uuid.parse(f.get("id")));
  revalidatePath(CONTAB, "layout");
}

export async function salvarSocio(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = socioSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const id = f.get("id");
  const { error } = id && uuid.safeParse(id).success ? await db.from("partners").update(p.data).eq("id", id) : await db.from("partners").insert(p.data);
  if (error) return falha();
  return feito("socios");
}

export async function excluirSocio(f: FormData) {
  const { db } = await requireMembro();
  // sócio com movimentações é protegido pelo banco (restrict)
  await db.from("partners").delete().eq("id", uuid.parse(f.get("id")));
  revalidatePath(CONTAB, "layout");
}

export async function salvarMovimento(_: FormState, f: FormData): Promise<FormState> {
  const { db } = await requireMembro();
  const p = movSocioSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const { error } = await db.from("partner_moves").insert(p.data);
  if (error) return falha();
  return feito("socios");
}

export async function excluirMovimento(f: FormData) {
  const { db } = await requireMembro();
  await db.from("partner_moves").delete().eq("id", uuid.parse(f.get("id")));
  revalidatePath(CONTAB, "layout");
}

export async function salvarConfig(_: FormState, f: FormData): Promise<FormState> {
  const { db, membro } = await requireMembro();
  if (membro.papel !== "admin") return { erro: "Só administradores alteram as configurações." };
  const p = configSchema.safeParse(data(f));
  if (!p.success) return { erro: primeiroErro(p.error) };
  const linhas = CONFIG_CHAVES.map((chave) => ({ chave, valor: String(p.data[chave] ?? "") }));
  const { error } = await db.from("app_settings").upsert(linhas);
  if (error) return falha();
  return feito("cadastros");
}
