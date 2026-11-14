"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigurado } from "@/lib/supabase/env";
import { site } from "@/lib/site";

export type LoginState = { erro?: string; aviso?: string };

const credenciais = z.object({
  email: z.string().trim().toLowerCase().email("Escreva um e-mail válido."),
  senha: z.string().min(8, "A senha tem pelo menos 8 caracteres.").max(200),
});

function destinoSeguro(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  // só caminhos internos do painel: evita redirecionamento aberto
  return /^\/painel(\/[\w\-/]*)?$/.test(s) ? s : "/painel";
}

export async function entrar(_: LoginState, form: FormData): Promise<LoginState> {
  if (!supabaseConfigurado()) return { erro: "O login ainda não foi configurado. Veja as instruções acima." };
  const p = credenciais.safeParse({ email: form.get("email"), senha: form.get("senha") });
  if (!p.success) return { erro: p.error.issues[0].message };

  const db = await createClient();
  const { error } = await db.auth.signInWithPassword({ email: p.data.email, password: p.data.senha });
  // mensagem única: não revela se o e-mail existe
  if (error) return { erro: "E-mail ou senha incorretos. Confira e tente de novo." };

  redirect(destinoSeguro(form.get("volta")));
}

export async function esqueciSenha(_: LoginState, form: FormData): Promise<LoginState> {
  if (!supabaseConfigurado()) return { erro: "O login ainda não foi configurado. Veja as instruções acima." };
  const email = z.string().trim().toLowerCase().email().safeParse(form.get("email"));
  if (!email.success) return { erro: "Escreva o e-mail da sua conta para receber o link." };

  const h = await headers();
  const origin = h.get("origin") ?? site.url;
  const db = await createClient();
  await db.auth.resetPasswordForEmail(email.data, { redirectTo: `${origin}/auth/confirm?next=/painel/senha` });
  return { aviso: "Se esse e-mail tiver acesso, o link para criar uma nova senha chega em alguns minutos." };
}

export async function sair() {
  const db = await createClient();
  await db.auth.signOut();
  redirect("/entrar");
}
