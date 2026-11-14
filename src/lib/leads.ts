import { z } from "zod";

export const TIPOS_PROJETO = {
  landing: "Site simples",
  site: "Site + CRM + painel",
  sistema: "Sistema sob medida",
  identidade: "Identidade visual",
  nao_sei: "Ainda não sei",
} as const;
export type TipoProjeto = keyof typeof TIPOS_PROJETO;

const MIN_MS_PREENCHIMENTO = 3000;

export function normalizarWhatsapp(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("55") && d.length >= 12) d = d.slice(2);
  if (d.length < 10 || d.length > 11) return null;
  return `55${d}`;
}

const schema = z.object({
  nome: z.string().trim().min(2, "Escreva seu nome.").max(80, "Nome muito longo."),
  whatsapp: z.string().trim().min(1, "Escreva seu WhatsApp com DDD."),
  tipo: z.enum(Object.keys(TIPOS_PROJETO) as [TipoProjeto, ...TipoProjeto[]], {
    errorMap: () => ({ message: "Escolha o que você precisa." }),
  }),
  mensagem: z.string().trim().max(1000, "Use no máximo 1000 caracteres.").optional().default(""),
});

export type Lead = { nome: string; whatsapp: string; tipo: TipoProjeto; mensagem: string };
export type LeadErrors = Partial<Record<keyof Lead, string>>;
export type ParseResult =
  | { ok: true; lead: Lead }
  | { ok: false; spam: boolean; errors: LeadErrors };

export function parseLead(input: Record<string, unknown>, now = Date.now()): ParseResult {
  // Honeypot e tempo mínimo: robôs preenchem tudo e enviam na hora.
  const honeypot = String(input.empresa_site ?? "");
  const iniciado = Number(input.iniciado_em ?? 0);
  if (honeypot.length > 0 || !iniciado || now - iniciado < MIN_MS_PREENCHIMENTO) {
    return { ok: false, spam: true, errors: {} };
  }

  const r = schema.safeParse(input);
  const errors: LeadErrors = {};
  if (!r.success) {
    for (const issue of r.error.issues) {
      const k = issue.path[0] as keyof Lead;
      errors[k] ??= issue.message;
    }
  }
  const zap = normalizarWhatsapp(String(input.whatsapp ?? ""));
  if (!zap && !errors.whatsapp) errors.whatsapp = "Confira o número: DDD + número, como (38) 99999-1234.";

  if (!r.success || !zap) return { ok: false, spam: false, errors };
  return { ok: true, lead: { ...r.data, whatsapp: zap } };
}
