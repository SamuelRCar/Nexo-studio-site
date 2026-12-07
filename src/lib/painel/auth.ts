import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Membro = { user_id: string; nome: string; papel: "admin" | "membro" };

/** Garante usuário logado E membro da equipe. Use no topo de toda página e action do painel. */
export const requireMembro = cache(async () => {
  const db = await createClient();
  // getClaims confere a assinatura do token aqui mesmo (chave ES256 do projeto), sem ir ao Supabase.
  // O middleware já chama getUser a cada requisição do /painel, que é quem barra sessão revogada.
  const { data } = await db.auth.getClaims();
  if (!data?.claims?.sub) redirect("/entrar");
  const user = { id: data.claims.sub };
  const { data: membro } = await db
    .from("team_members")
    .select("user_id, nome, papel")
    .eq("user_id", user.id)
    .maybeSingle<Membro>();
  if (!membro) {
    await db.auth.signOut();
    redirect("/entrar?erro=acesso");
  }
  return { db, user, membro };
});
