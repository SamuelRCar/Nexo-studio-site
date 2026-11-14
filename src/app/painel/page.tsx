import Link from "next/link";
import { requireMembro } from "@/lib/painel/auth";
import { brl, dataBR, hojeISO, resumoCobrancas, situacaoCobranca, diasEntre } from "@/lib/financeiro";
import { SectionTitle, SituacaoBadge, Empty, Tag, zapLink } from "@/components/painel/ui";
import { QuickAction } from "@/components/painel/ActionForm";
import { marcarCobranca } from "./actions";
import { TIPOS_EVENTO } from "@/lib/painel/schemas";
import { TIPOS_PROJETO } from "@/lib/leads";

type Cob = {
  id: string; vencimento: string; valor: string; status: string; pago_em: string | null; descricao: string | null;
  projects: { id: string; titulo: string } | null;
  clients: { id: string; empresa: string } | null;
};

export default async function Inicio() {
  const { db, membro } = await requireMembro();
  const hoje = hojeISO();
  const mes = hoje.slice(0, 7);
  const em7 = new Date(Date.parse(`${hoje}T12:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  const em14 = new Date(Date.parse(`${hoje}T12:00:00Z`) + 14 * 86_400_000).toISOString().slice(0, 10);

  const [cobs, eventos, leads, entregas] = await Promise.all([
    db
      .from("charges")
      .select("id, vencimento, valor, status, pago_em, descricao, projects(id, titulo), clients(id, empresa)")
      .or(`status.eq.pendente,and(status.eq.pago,pago_em.gte.${mes}-01)`)
      .order("vencimento")
      .returns<Cob[]>(),
    db
      .from("events")
      .select("id, titulo, tipo, inicio, clients(empresa)")
      .gte("inicio", `${hoje}T00:00:00-03:00`)
      .lte("inicio", `${em7}T23:59:59-03:00`)
      .order("inicio")
      .limit(8),
    db.from("leads").select("id, nome, whatsapp, tipo, created_at").eq("status", "novo").order("created_at", { ascending: false }).limit(5),
    db
      .from("projects")
      .select("id, titulo, data_entrega, clients(empresa)")
      .in("status", ["proposta", "em_andamento"])
      .gte("data_entrega", hoje)
      .lte("data_entrega", em14)
      .order("data_entrega")
      .limit(5),
  ]);

  const lista = cobs.data ?? [];
  const r = resumoCobrancas(lista, hoje);
  const pendentesFoco = lista.filter((c) => c.status === "pendente" && c.vencimento <= em7);
  const diaSemana = new Date(`${hoje}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  const frase =
    r.qtdAtrasadas > 0
      ? `${r.qtdAtrasadas} ${r.qtdAtrasadas === 1 ? "cobrança atrasada soma" : "cobranças atrasadas somam"} ${brl(r.atrasado)}. Comece por elas.`
      : (leads.data?.length ?? 0) > 0
        ? `Nenhuma cobrança atrasada. ${leads.data!.length} ${leads.data!.length === 1 ? "lead novo espera" : "leads novos esperam"} resposta.`
        : "Nada atrasado e nenhum lead esperando. Bom dia para avançar nos projetos.";

  return (
    <div className="space-y-10">
      <header className="border-b border-ink pb-6">
        <p className="font-mono text-sm capitalize text-stone">{diaSemana}</p>
        <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-[-0.025em] md:text-[34px]">
          Olá, {membro.nome.split(" ")[0]}
        </h1>
        <p className="mt-2 max-w-[640px] text-lg text-graphite">{frase}</p>
      </header>

      <dl className="grid grid-cols-1 border-y border-line sm:grid-cols-3">
        {[
          { k: "Atrasado", v: r.atrasado, tone: r.atrasado > 0 ? "text-alert" : "text-ink" },
          { k: "A receber neste mês", v: r.aReceberMes, tone: "text-ink" },
          { k: "Recebido neste mês", v: r.recebidoMes, tone: "text-ok" },
        ].map((m, i) => (
          <div key={m.k} className={`py-5 sm:px-6 ${i > 0 ? "border-t border-line sm:border-l sm:border-t-0" : "sm:pl-0"}`}>
            <dt className="text-sm text-graphite">{m.k}</dt>
            <dd className={`mt-1 font-mono text-[26px] font-medium tabular-nums ${m.tone}`}>{brl(m.v)}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-10 xl:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="t-cob">
          <SectionTitle href="/painel/financeiro" linkLabel="Financeiro">
            <span id="t-cob">Cobranças para resolver</span>
          </SectionTitle>
          {pendentesFoco.length === 0 ? (
            <Empty title="Nada vencendo nos próximos 7 dias">Cadastre cobranças dentro de cada projeto para elas aparecerem aqui.</Empty>
          ) : (
            <ul>
              {pendentesFoco.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3">
                  <div className="min-w-0 flex-1">
                    <Link href={c.projects ? `/painel/projetos/${c.projects.id}` : `/painel/clientes/${c.clients?.id}`} className="font-semibold hover:underline">
                      {c.clients?.empresa ?? "Cliente"}
                    </Link>
                    <p className="truncate text-sm text-graphite">
                      {c.projects ? `${c.projects.titulo} · ` : ""}{c.descricao ?? "Cobrança"} · {dataBR(c.vencimento)}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums">{brl(c.valor)}</span>
                  <SituacaoBadge s={situacaoCobranca(c, hoje)} />
                  <form action={marcarCobranca}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="acao" value="pagar" />
                    <QuickAction label="Recebi" tone="primary" />
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="t-ag">
          <SectionTitle href="/painel/agenda" linkLabel="Agenda">
            <span id="t-ag">Próximos 7 dias</span>
          </SectionTitle>
          {(eventos.data?.length ?? 0) === 0 && (entregas.data?.length ?? 0) === 0 ? (
            <Empty title="Agenda livre esta semana" />
          ) : (
            <ul>
              {eventos.data?.map((e) => {
                const d = new Date(e.inicio);
                return (
                  <li key={e.id} className="flex gap-4 border-b border-line py-3">
                    <span className="w-16 shrink-0 font-mono text-sm tabular-nums text-graphite">
                      {d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" })}
                      <br />
                      {d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold">{e.titulo}</p>
                      <p className="text-sm text-graphite">
                        {TIPOS_EVENTO[e.tipo as keyof typeof TIPOS_EVENTO]}
                        {(e.clients as unknown as { empresa: string } | null)?.empresa ? ` · ${(e.clients as unknown as { empresa: string }).empresa}` : ""}
                      </p>
                    </div>
                  </li>
                );
              })}
              {entregas.data?.map((p) => (
                <li key={p.id} className="flex gap-4 border-b border-line py-3">
                  <span className="w-16 shrink-0 font-mono text-sm tabular-nums text-graphite">{dataBR(p.data_entrega).slice(0, 5)}</span>
                  <div className="min-w-0">
                    <Link href={`/painel/projetos/${p.id}`} className="font-semibold hover:underline">
                      Entrega: {p.titulo}
                    </Link>
                    <p className="text-sm text-graphite">
                      {(p.clients as unknown as { empresa: string } | null)?.empresa} · em {diasEntre(hoje, p.data_entrega!)} dias
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="t-leads">
        <SectionTitle href="/painel/leads" linkLabel="Todos os leads">
          <span id="t-leads">Leads novos do site</span>
        </SectionTitle>
        {(leads.data?.length ?? 0) === 0 ? (
          <Empty title="Nenhum lead novo">Quem preencher o formulário do site aparece aqui na hora.</Empty>
        ) : (
          <ul>
            {leads.data!.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3">
                <p className="min-w-0 flex-1 font-semibold">{l.nome}</p>
                <Tag tone="blue">{TIPOS_PROJETO[l.tipo as keyof typeof TIPOS_PROJETO] ?? l.tipo}</Tag>
                <span className="font-mono text-sm text-graphite">{dataBR(l.created_at)}</span>
                {zapLink(l.whatsapp) && (
                  <a href={zapLink(l.whatsapp)!} target="_blank" rel="noopener" className="btn btn-primary min-h-9 px-3 text-sm">
                    Responder no WhatsApp
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
