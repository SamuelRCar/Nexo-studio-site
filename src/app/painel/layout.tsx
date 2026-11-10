import type { Metadata } from "next";
import { requireMembro } from "@/lib/painel/auth";
import { Sidebar } from "@/components/painel/Sidebar";
import { sair } from "@/app/entrar/actions";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s · Painel NEXO" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const { db, membro } = await requireMembro();
  const { count } = await db.from("leads").select("id", { count: "exact", head: true }).eq("status", "novo");

  return (
    <div className="min-h-svh bg-paper lg:flex">
      <Sidebar nome={membro.nome} leadsNovos={count ?? 0} sair={sair} />
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </main>
    </div>
  );
}
