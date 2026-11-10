"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { parseLead, type LeadErrors } from "@/lib/leads";
import { createAdminClient } from "@/lib/supabase/admin";

export type LeadState =
  | { status: "idle" }
  | { status: "ok"; nome: string }
  | { status: "erro"; errors: LeadErrors; mensagem?: string };

const LIMITE_POR_IP = 3; // envios
const JANELA_MIN = 10; // minutos

function hashIp(ip: string) {
  const salt = process.env.LEAD_IP_SALT ?? "nexo";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export async function enviarLead(_prev: LeadState, form: FormData): Promise<LeadState> {
  const parsed = parseLead(Object.fromEntries(form));

  if (!parsed.ok) {
    // Spam recebe "ok" falso para não ensinar o robô a contornar.
    if (parsed.spam) return { status: "ok", nome: "" };
    return { status: "erro", errors: parsed.errors };
  }

  const db = createAdminClient();
  if (!db) {
    return {
      status: "erro",
      errors: {},
      mensagem: "O formulário está em manutenção. Chame a gente no WhatsApp, respondemos por lá.",
    };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconhecido";
  const ipHash = hashIp(ip);

  const desde = new Date(Date.now() - JANELA_MIN * 60_000).toISOString();
  const { count } = await db
    .from("leads")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", desde);

  if ((count ?? 0) >= LIMITE_POR_IP) {
    return {
      status: "erro",
      errors: {},
      mensagem: "Recebemos vários pedidos seguidos daqui. Tente de novo em alguns minutos ou chame no WhatsApp.",
    };
  }

  const { error } = await db.from("leads").insert({
    nome: parsed.lead.nome,
    whatsapp: parsed.lead.whatsapp,
    tipo: parsed.lead.tipo,
    mensagem: parsed.lead.mensagem || null,
    origem: "site",
    ip_hash: ipHash,
  });

  if (error) {
    console.error("[lead] falha ao gravar", error.code);
    return {
      status: "erro",
      errors: {},
      mensagem: "Não conseguimos enviar agora. Chame a gente no WhatsApp, respondemos por lá.",
    };
  }

  return { status: "ok", nome: parsed.lead.nome.split(" ")[0] };
}
