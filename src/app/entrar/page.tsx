import type { Metadata } from "next";
import Link from "next/link";
import { LogoSymbol } from "@/components/brand/Logo";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false, follow: false },
};

export default async function Entrar({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <main className="grid min-h-svh place-items-center px-4 py-16">
      <div className="w-full max-w-[400px]">
        <Link href="/" aria-label="Voltar ao site" className="inline-flex">
          <LogoSymbol size={40} />
        </Link>
        <h1 className="mt-8 text-[32px] font-bold leading-tight tracking-[-0.03em]">Área da equipe</h1>
        <p className="mt-2 text-graphite">Acesso só por convite. Use o e-mail em que você recebeu o convite.</p>
        {sp.erro === "config" && (
          <p className="mt-6 border border-alert bg-white p-4 text-sm" role="alert">
            O Supabase ainda não está configurado. Preencha o arquivo <code className="font-mono">.env.local</code>.
          </p>
        )}
        {sp.erro === "acesso" && (
          <p className="mt-6 border border-alert bg-white p-4 text-sm" role="alert">
            Esta conta não faz parte da equipe NEXO. Peça um convite a um administrador.
          </p>
        )}
        <LoginForm volta={sp.volta ?? "/painel"} />
      </div>
    </main>
  );
}
