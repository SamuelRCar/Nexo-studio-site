import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Link do e-mail de convite / recuperação de senha.
// Template do Supabase deve apontar para: {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? "/painel/senha";
  const next = /^\/painel(\/[\w\-/]*)?$/.test(nextParam) ? nextParam : "/painel";

  if (tokenHash && type) {
    const db = await createClient();
    const { error } = await db.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      // convite e recuperação levam a criar a senha
      const dest = type === "invite" || type === "recovery" ? "/painel/senha" : next;
      return NextResponse.redirect(new URL(dest, request.url));
    }
  }
  return NextResponse.redirect(new URL("/entrar?erro=link", request.url));
}
