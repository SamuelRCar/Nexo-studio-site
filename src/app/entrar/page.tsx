import type { Metadata } from "next";
import Link from "next/link";
import { LogoSymbol } from "@/components/brand/Logo";
import { supabaseConfigurado } from "@/lib/supabase/env";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false, follow: false },
};

const emDesenvolvimento = process.env.NODE_ENV !== "production";

export default async function Entrar({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const configurado = supabaseConfigurado();

  return (
    <main className="grid min-h-svh place-items-center px-4 py-16">
      <div className="w-full max-w-[400px]">
        <Link href="/" aria-label="Voltar ao site" className="inline-flex">
          <LogoSymbol size={40} />
        </Link>
        <h1 className="mt-8 text-[32px] font-bold leading-tight tracking-[-0.03em]">Área da equipe</h1>
        <p className="mt-2 text-graphite">Acesso só para quem já faz parte da equipe NEXO.</p>

        {!configurado && (
          <div className="mt-6 border border-alert bg-white p-4 text-sm leading-relaxed" role="alert">
            <p className="font-semibold">O login ainda não está configurado.</p>
            {emDesenvolvimento ? (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-graphite">
                <li>Crie um projeto no Supabase e rode <code className="font-mono">supabase/migrations/0001_crm.sql</code> no SQL Editor.</li>
                <li>
                  Em <code className="font-mono">web/.env.local</code>, preencha a URL, a chave anon e a service role
                  (Project Settings → API).
                </li>
                <li>
                  No terminal, dentro de <code className="font-mono">web</code>, rode{" "}
                  <code className="font-mono">npm run doctor</code> para conferir e{" "}
                  <code className="font-mono">npm run criar-admin</code> para criar o seu acesso.
                </li>
                <li>Reinicie o servidor (<code className="font-mono">npm run dev</code>) e entre aqui.</li>
              </ol>
            ) : (
              <p className="mt-2 text-graphite">Tente de novo em alguns minutos.</p>
            )}
          </div>
        )}
        {sp.erro === "acesso" && (
          <p className="mt-6 border border-alert bg-white p-4 text-sm" role="alert">
            Esta conta não faz parte da equipe NEXO. Peça acesso a um administrador.
          </p>
        )}
        {sp.erro === "link" && (
          <p className="mt-6 border border-alert bg-white p-4 text-sm" role="alert">
            Esse link expirou ou já foi usado. Peça um novo convite ou use &ldquo;Esqueci a senha&rdquo;.
          </p>
        )}
        <LoginForm volta={sp.volta ?? "/painel"} />
      </div>
    </main>
  );
}
