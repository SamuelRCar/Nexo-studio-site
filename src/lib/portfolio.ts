import "server-only";
import { createClient } from "@supabase/supabase-js";
import { portfolioReserva, type Caso } from "@/content/portfolio";
import { SUPABASE_URL, SUPABASE_ANON_KEY, supabaseConfigurado } from "@/lib/supabase/env";

const TIPO_LABEL: Record<string, string> = {
  landing: "Site simples",
  site: "Site",
  sistema: "Sistema",
  identidade: "Identidade visual",
};

/** Projetos marcados "mostrar no site" no CRM; sem CRM ou sem projetos, usa a lista de reserva. */
export async function getPortfolio(): Promise<Caso[]> {
  if (!supabaseConfigurado()) return portfolioReserva;
  try {
    const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const { data, error } = await db
      .from("public_portfolio")
      .select("id, titulo, tipo, resumo, capa_url, link_site")
      .order("ordem", { ascending: true })
      .limit(12);
    if (error || !data || data.length === 0) return portfolioReserva;
    return data.map((p) => ({
      slug: p.id,
      titulo: p.titulo,
      tipo: TIPO_LABEL[p.tipo] ?? p.tipo,
      resumo: p.resumo ?? "",
      imagem: p.capa_url || "/work/web.png",
      link: p.link_site,
    }));
  } catch {
    return portfolioReserva;
  }
}
