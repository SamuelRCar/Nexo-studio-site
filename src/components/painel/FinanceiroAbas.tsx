import Link from "next/link";

const abas = [
  { id: "geral", label: "Visão geral", href: "/painel/financeiro" },
  { id: "mensagens", label: "Mensagens", href: "/painel/financeiro/mensagens" },
] as const;

export function FinanceiroAbas({ ativa }: { ativa: (typeof abas)[number]["id"] }) {
  return (
    <nav className="flex gap-2" aria-label="Seções do financeiro">
      {abas.map((a) => (
        <Link
          key={a.id}
          href={a.href}
          aria-current={a.id === ativa ? "page" : undefined}
          className={`inline-flex min-h-10 items-center border px-4 text-sm font-semibold ${a.id === ativa ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}
        >
          {a.label}
        </Link>
      ))}
    </nav>
  );
}
