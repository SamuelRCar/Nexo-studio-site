"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoSymbol } from "@/components/brand/Logo";

const itens = [
  { href: "/painel", label: "Início" },
  { href: "/painel/leads", label: "Leads" },
  { href: "/painel/clientes", label: "Clientes" },
  { href: "/painel/projetos", label: "Projetos" },
  { href: "/painel/financeiro", label: "Financeiro" },
  { href: "/painel/contabilidade", label: "Contabilidade" },
  { href: "/painel/agenda", label: "Agenda" },
  { href: "/painel/equipe", label: "Equipe" },
];

export function Sidebar({ nome, leadsNovos, sair }: { nome: string; leadsNovos: number; sair: () => Promise<void> }) {
  const path = usePathname();
  const ativo = (h: string) => (h === "/painel" ? path === h : path.startsWith(h));

  return (
    <>
      {/* desktop */}
      <aside className="sticky top-0 hidden h-svh w-[232px] shrink-0 flex-col bg-ink px-6 py-7 text-paper lg:flex">
        <Link href="/painel" aria-label="Início do painel">
          <LogoSymbol size={34} inverted />
        </Link>
        <nav className="mt-10 flex-1" aria-label="Painel">
          <ul>
            {itens.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={ativo(i.href) ? "page" : undefined}
                  className={`flex min-h-11 items-center justify-between border-b border-graphite font-mono text-[14px] transition-colors ${ativo(i.href) ? "text-paper" : "text-[#a9b3c4] hover:text-paper"}`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`h-1.5 w-1.5 ${ativo(i.href) ? "bg-cobalt" : "bg-transparent"}`} aria-hidden="true" />
                    {i.label}
                  </span>
                  {i.href === "/painel/leads" && leadsNovos > 0 && (
                    <span className="bg-cobalt px-1.5 text-xs text-white" aria-label={`${leadsNovos} novos`}>
                      {leadsNovos}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-graphite pt-4">
          <p className="truncate text-sm">{nome}</p>
          <div className="mt-2 flex gap-4 font-mono text-xs text-[#a9b3c4]">
            <Link href="/painel/senha" className="hover:text-paper">Senha</Link>
            <form action={sair}>
              <button className="hover:text-paper">Sair</button>
            </form>
            <Link href="/" className="hover:text-paper">Site</Link>
          </div>
        </div>
      </aside>

      {/* celular / tablet */}
      <header className="z-30 bg-ink text-paper sm:sticky sm:top-0 lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/painel" aria-label="Início do painel">
            <LogoSymbol size={28} inverted />
          </Link>
          <form action={sair}>
            <button className="min-h-11 font-mono text-xs text-[#a9b3c4]">Sair</button>
          </form>
        </div>
        {/* todas as abas visíveis, em linhas: rolagem lateral escondida não funciona com mouse */}
        <nav className="border-t border-graphite" aria-label="Painel">
          <ul className="flex flex-wrap px-2">
            {itens.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={ativo(i.href) ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-1.5 border-b-2 px-3 font-mono text-[13px] ${ativo(i.href) ? "border-cobalt text-paper" : "border-transparent text-[#a9b3c4]"}`}
                >
                  {i.label}
                  {i.href === "/painel/leads" && leadsNovos > 0 && (
                    <span className="bg-cobalt px-1 text-[11px] text-white">{leadsNovos}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
    </>
  );
}
