import Link from "next/link";
import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, SectionTitle, Empty } from "@/components/painel/ui";
import { QuickAction } from "@/components/painel/ActionForm";
import { CobrancaRow, type CobrancaLinha } from "@/components/painel/CobrancaRow";
import { GraficoLinha, GraficoRosca, GraficoBarras } from "@/components/painel/charts/Graficos";
import { FinanceiroAbas } from "@/components/painel/FinanceiroAbas";
import { lancarMensalidades } from "../actions";
import { agrupar, brl, hojeISO, resumoCobrancas, serieMensal, somaMes } from "@/lib/financeiro";
import { TIPOS } from "@/lib/painel/schemas";

export const metadata = { title: "Financeiro" };

export default async function Financeiro({ searchParams }: { searchParams: Promise<{ barras?: string }> }) {
  const { db } = await requireMembro();
  const porCliente = (await searchParams).barras === "cliente";
  const hoje = hojeISO();
  const mes = hoje.slice(0, 7);
  const inicioJanela = `${somaMes(mes, -11)}-01`;

  const [{ data }, { data: contratados }] = await Promise.all([
    db
      .from("charges")
      .select(
        "id, descricao, vencimento, valor, status, forma, pago_em, mensalidade_ref, clients(id, empresa, contato_nome, whatsapp, link_site), projects(id, titulo, tipo)",
      )
      .or(`status.eq.pendente,pago_em.gte.${inicioJanela}`)
      .order("vencimento")
      .limit(2000)
      .returns<CobrancaLinha[]>(),
    db
      .from("projects")
      .select("id, titulo, valor, parcelas, clients(empresa), charges(id)")
      .in("status", ["em_andamento", "entregue", "pausado"])
      .gt("valor", 0)
      .order("data_fechamento")
      .returns<{ id: string; titulo: string; valor: number; parcelas: number | null; clients: { empresa: string } | null; charges: { id: string }[] }[]>(),
  ]);

  const lista = data ?? [];
  // Contrato fechado sem nenhuma cobrança gerada: dinheiro a receber que ainda não tem vencimento.
  const semData = (contratados ?? []).filter((p) => p.charges.length === 0);
  const totalSemData = semData.reduce((s, p) => s + Number(p.valor), 0);
  const r = resumoCobrancas(lista, hoje);
  const atrasadas = lista.filter((c) => c.status === "pendente" && c.vencimento < hoje);
  const doMes = lista.filter((c) => c.status === "pendente" && c.vencimento >= hoje && c.vencimento.startsWith(mes));
  const proximas = lista.filter((c) => c.status === "pendente" && c.vencimento > `${mes}-31`);
  const pagasMes = lista.filter((c) => c.status === "pago" && c.pago_em?.startsWith(mes));

  const serie = serieMensal(lista, hoje);
  const barras = agrupar(lista, (c) =>
    porCliente ? c.clients?.empresa : c.mensalidade_ref ? "Mensalidades" : c.projects?.tipo ? TIPOS[c.projects.tipo as keyof typeof TIPOS] : "Cobranças avulsas",
  );

  const grupos = [
    { t: "Atrasadas", itens: atrasadas, vazio: "Nenhuma cobrança atrasada." },
    { t: "Vencem neste mês", itens: doMes, vazio: "Nada mais vence neste mês." },
    { t: "Próximos meses", itens: proximas, vazio: "Nenhuma cobrança lançada para os próximos meses." },
    { t: "Recebidas neste mês", itens: pagasMes, vazio: "Nenhum pagamento registrado neste mês ainda." },
  ];

  const caixa = "border border-line bg-white p-4 md:p-5";

  return (
    <div className="space-y-8">
      <PageHeader title="Financeiro" sub="Cobranças de todos os projetos e mensalidades. Marque “Recebi” quando o pagamento cair.">
        <form action={lancarMensalidades}>
          <QuickAction label="Lançar mensalidades do mês" tone="primary" />
        </form>
      </PageHeader>
      <FinanceiroAbas ativa="geral" />

      <dl className="grid grid-cols-1 border-y border-line sm:grid-cols-3">
        {[
          ["Atrasado", r.atrasado, r.atrasado > 0 ? "text-alert" : ""],
          ["A receber neste mês", r.aReceberMes, ""],
          ["Recebido neste mês", r.recebidoMes, "text-ok"],
        ].map(([k, v, tone], i) => (
          <div key={String(k)} className={`py-5 sm:px-6 ${i > 0 ? "border-t border-line sm:border-l sm:border-t-0" : "sm:pl-0"}`}>
            <dt className="text-sm text-graphite">{k}</dt>
            <dd className={`mt-1 font-mono text-[26px] font-medium tabular-nums ${tone}`}>{brl(Number(v))}</dd>
          </div>
        ))}
      </dl>

      {semData.length > 0 && (
        <section>
          <SectionTitle>
            A receber, ainda sem data <span className="font-mono text-sm font-normal text-stone">· {brl(totalSemData)}</span>
          </SectionTitle>
          <p className="mb-2 text-sm text-graphite">
            Contratos fechados sem cobrança gerada. Na entrega, abra o projeto e use “Gerar parcelas”: eles passam para as listas e totais com vencimento.
          </p>
          <ul>
            {semData.map((p) => (
              <li key={p.id} className="border-b border-line">
                <Link href={`/painel/projetos/${p.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 py-2 hover:bg-white">
                  <span className="min-w-0">
                    <span className="block break-words font-semibold">{p.clients?.empresa}</span>
                    <span className="block break-words text-sm text-graphite">{p.titulo}</span>
                  </span>
                  <span className="text-right font-mono tabular-nums">
                    <span className="block">{brl(Number(p.valor))}</span>
                    {(p.parcelas ?? 1) > 1 && (
                      <span className="block text-xs text-stone">
                        {p.parcelas}x de {brl(Number(p.valor) / Number(p.parcelas))}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Gráficos" className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <div className={`${caixa} lg:col-span-2`}>
          <h2 className="text-lg font-bold tracking-[-0.01em]">Quanto entrou por mês</h2>
          <p className="mb-3 text-sm text-graphite">Últimos 12 meses e a previsão dos próximos, pelas cobranças ainda pendentes.</p>
          <GraficoLinha pontos={serie} mesAtual={mes} />
        </div>
        <div className={caixa}>
          <h2 className="text-lg font-bold tracking-[-0.01em]">Como está este mês</h2>
          <p className="mb-3 text-sm text-graphite">Recebido, a receber e atrasado.</p>
          <GraficoRosca recebido={r.recebidoMes} aReceber={r.aReceberMes} atrasado={r.atrasado} />
        </div>
        <div className={caixa}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.01em]">{porCliente ? "Receita por cliente" : "Receita por serviço"}</h2>
              <p className="mb-3 text-sm text-graphite">Últimos 12 meses, sem cobranças canceladas.</p>
            </div>
            <nav className="flex gap-1" aria-label="Agrupar por">
              {[["servico", "Serviço"], ["cliente", "Cliente"]].map(([k, l]) => (
                <Link
                  key={k}
                  href={`/painel/financeiro${k === "cliente" ? "?barras=cliente" : ""}`}
                  aria-current={(k === "cliente") === porCliente ? "page" : undefined}
                  className={`inline-flex min-h-9 items-center border px-3 text-sm font-semibold ${(k === "cliente") === porCliente ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}
                >
                  {l}
                </Link>
              ))}
            </nav>
          </div>
          <GraficoBarras dados={barras} />
        </div>
      </section>

      {grupos.map((g) => (
        <section key={g.t}>
          <SectionTitle>
            {g.t} <span className="font-mono text-sm font-normal text-stone">· {g.itens.length}</span>
          </SectionTitle>
          {g.itens.length === 0 ? (
            <Empty title={g.vazio} />
          ) : (
            <ul>{g.itens.map((c) => <CobrancaRow key={c.id} c={c} hoje={hoje} mostrarProjeto />)}</ul>
          )}
        </section>
      ))}
    </div>
  );
}
