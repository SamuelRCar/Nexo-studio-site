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
  STATUS_LEAD,
  primeiroErro,
} from "@/lib/painel/schemas";
import { hojeISO, parseValor } from "@/lib/financeiro";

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
  const forma = ["pix", "boleto", "cartao", "transferencia", "dinheiro"].includes(s.data.forma ?? "") ? s.data.forma : null;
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
