import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, SectionTitle, Empty } from "@/components/painel/ui";
import { CobrancaRow, type CobrancaLinha } from "@/components/painel/CobrancaRow";
import { brl, hojeISO, resumoCobrancas } from "@/lib/financeiro";

export const metadata = { title: "Financeiro" };

export default async function Financeiro() {
  const { db } = await requireMembro();
  const hoje = hojeISO();
  const mes = hoje.slice(0, 7);
  const inicioMes = `${mes}-01`;

  const { data } = await db
    .from("charges")
    .select("id, descricao, vencimento, valor, status, forma, pago_em, projects(id, titulo, clients(id, empresa))")
    .or(`status.eq.pendente,pago_em.gte.${inicioMes}`)
    .order("vencimento")
    .limit(500)
    .returns<CobrancaLinha[]>();

  const lista = data ?? [];
  const r = resumoCobrancas(lista, hoje);
  const atrasadas = lista.filter((c) => c.status === "pendente" && c.vencimento < hoje);
  const doMes = lista.filter((c) => c.status === "pendente" && c.vencimento >= hoje && c.vencimento.startsWith(mes));
  const proximas = lista.filter((c) => c.status === "pendente" && c.vencimento > `${mes}-31`);
  const pagasMes = lista.filter((c) => c.status === "pago");

  const grupos = [
    { t: "Atrasadas", itens: atrasadas, vazio: "Nenhuma cobrança atrasada." },
    { t: "Vencem neste mês", itens: doMes, vazio: "Nada mais vence neste mês." },
    { t: "Próximos meses", itens: proximas, vazio: "Nenhuma cobrança lançada para os próximos meses." },
    { t: "Recebidas neste mês", itens: pagasMes, vazio: "Nenhum pagamento registrado neste mês ainda." },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="Financeiro" sub="Cobranças de todos os projetos. Marque “Recebi” quando o pagamento cair." />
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
