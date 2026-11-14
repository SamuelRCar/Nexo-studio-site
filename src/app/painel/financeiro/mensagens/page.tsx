import Link from "next/link";
import { requireMembro } from "@/lib/painel/auth";
import { PageHeader, SectionTitle, Drawer, Field, Select, TextArea, Tag, Empty, inputCls } from "@/components/painel/ui";
import { ActionForm, QuickAction } from "@/components/painel/ActionForm";
import { CopiarMensagem } from "@/components/painel/CopiarMensagem";
import { FinanceiroAbas } from "@/components/painel/FinanceiroAbas";
import { salvarModelo, excluirModelo, salvarPix } from "../../actions";
import { brl, dataBR, hojeISO, situacaoCobranca, diasEntre } from "@/lib/financeiro";
import { CATEGORIAS_MODELO, GATILHOS_MODELO } from "@/lib/painel/schemas";
import { VARIAVEIS, faltando, gatilhoDaSituacao, preencher, primeiroNome, type Vars } from "@/lib/mensagens";

export const metadata = { title: "Mensagens" };

type Modelo = { id: string; titulo: string; categoria: string; gatilho: string | null; texto: string };
type Cli = { id: string; empresa: string; contato_nome: string | null; whatsapp: string | null; link_site: string | null };
type Cob = {
  id: string; descricao: string | null; vencimento: string; valor: string; status: string;
  clients: Cli | null; projects: { titulo: string; link_site: string | null } | null;
};

const uuidOk = (s?: string) => !!s && /^[0-9a-f-]{36}$/i.test(s);

export default async function Mensagens({ searchParams }: { searchParams: Promise<{ cobranca?: string; cliente?: string; modelo?: string }> }) {
  const sp = await searchParams;
  const { db } = await requireMembro();
  const hoje = hojeISO();

  const [{ data: modelosData }, { data: pixRow }, { data: clientes }] = await Promise.all([
    db.from("message_templates").select("id, titulo, categoria, gatilho, texto").order("ordem").order("created_at").returns<Modelo[]>(),
    db.from("app_settings").select("valor").eq("chave", "pix").maybeSingle(),
    db.from("clients").select("id, empresa").order("empresa"),
  ]);
  const modelos = modelosData ?? [];
  const pix = pixRow?.valor ?? "";

  // contexto: uma cobrança específica ou um cliente (com a cobrança em aberto mais antiga)
  let cliente: Cli | null = null;
  let cobranca: Cob | null = null;
  if (uuidOk(sp.cobranca)) {
    const { data } = await db
      .from("charges")
      .select("id, descricao, vencimento, valor, status, clients(id, empresa, contato_nome, whatsapp, link_site), projects(titulo, link_site)")
      .eq("id", sp.cobranca!)
      .maybeSingle()
      .returns<Cob>();
    cobranca = data;
    cliente = data?.clients ?? null;
  } else if (uuidOk(sp.cliente)) {
    const { data: c } = await db.from("clients").select("id, empresa, contato_nome, whatsapp, link_site").eq("id", sp.cliente!).maybeSingle();
    cliente = c;
    if (c) {
      const { data } = await db
        .from("charges")
        .select("id, descricao, vencimento, valor, status, clients(id, empresa, contato_nome, whatsapp, link_site), projects(titulo, link_site)")
        .eq("client_id", c.id)
        .eq("status", "pendente")
        .order("vencimento")
        .limit(1)
        .maybeSingle()
        .returns<Cob>();
      cobranca = data;
    }
  }

  let projeto: { titulo: string; link_site: string | null } | null = cobranca?.projects ?? null;
  if (cliente && !projeto) {
    const { data } = await db.from("projects").select("titulo, link_site").eq("client_id", cliente.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    projeto = data;
  }

  const situacao = cobranca ? situacaoCobranca(cobranca, hoje) : null;
  const gatilho = situacao ? gatilhoDaSituacao(situacao) : null;
  const escolhido = modelos.find((m) => m.id === sp.modelo) ?? modelos.find((m) => gatilho && m.gatilho === gatilho) ?? modelos[0];

  const vars: Vars = cliente
    ? {
        nome: primeiroNome(cliente.contato_nome, cliente.empresa),
        empresa: cliente.empresa,
        valor: cobranca ? brl(cobranca.valor).replace(/ /g, " ") : "",
        vencimento: cobranca ? dataBR(cobranca.vencimento) : "",
        descricao: cobranca?.descricao ?? "",
        projeto: projeto?.titulo ?? "",
        link_site: cliente.link_site ?? projeto?.link_site ?? "",
        pix,
        dias_atraso: situacao?.tipo === "atrasada" ? String(situacao.dias) : cobranca && diasEntre(cobranca.vencimento, hoje) > 0 ? String(diasEntre(cobranca.vencimento, hoje)) : "",
      }
    : {};
  const texto = escolhido ? preencher(escolhido.texto, vars) : "";
  const faltam = escolhido && cliente ? faltando(escolhido.texto, vars) : [];

  const base = cobranca && uuidOk(sp.cobranca) ? `cobranca=${sp.cobranca}` : cliente ? `cliente=${cliente.id}` : "";

  return (
    <div className="space-y-8">
      <PageHeader title="Financeiro" sub="Mensagens prontas para cobrar, agradecer e acompanhar o cliente." />
      <FinanceiroAbas ativa="mensagens" />

      <section className="space-y-4">
        <SectionTitle>Montar mensagem</SectionTitle>
        <form className="flex flex-wrap items-end gap-3" role="search">
          <div className="min-w-[240px] flex-1 sm:max-w-[360px]">
            <label htmlFor="cliente" className="text-sm font-semibold">Cliente</label>
            <select id="cliente" name="cliente" defaultValue={cliente?.id ?? ""} className={inputCls}>
              <option value="">Escolha um cliente</option>
              {(clientes ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.empresa}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-ghost min-h-11 px-5 text-[15px]">Montar</button>
        </form>

        {!cliente ? (
          <Empty title="Escolha um cliente ou clique em “Cobrar” numa cobrança">
            A mensagem sai com nome, valor, vencimento e chave Pix já preenchidos.
          </Empty>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,280px)_1fr]">
            <div>
              <p className="label">Modelo</p>
              <ul className="mt-2">
                {modelos.map((m) => (
                  <li key={m.id}>
                    <Link
                      href={`/painel/financeiro/mensagens?${base}&modelo=${m.id}`}
                      aria-current={m.id === escolhido?.id ? "true" : undefined}
                      className={`flex min-h-11 items-center justify-between gap-2 border-b border-line px-1 text-[15px] ${m.id === escolhido?.id ? "font-bold text-cobalt" : "hover:text-cobalt"}`}
                    >
                      {m.titulo}
                      {gatilho && m.gatilho === gatilho && <Tag tone="blue">sugerido</Tag>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-3 text-sm text-graphite">
                Para <strong>{cliente.empresa}</strong>
                {cobranca && <> · {cobranca.descricao ?? "cobrança"} de {brl(cobranca.valor)} (vence {dataBR(cobranca.vencimento)})</>}
              </p>
              {faltam.length > 0 && (
                <p className="mb-3 border border-cobalt px-3 py-2 text-sm text-cobalt" role="status">
                  Falta preencher: {faltam.map((f) => `{${f}}`).join(", ")}.{" "}
                  {faltam.includes("pix") && "Cadastre a chave Pix mais abaixo. "}
                  Você pode completar no texto antes de copiar.
                </p>
              )}
              {escolhido ? <CopiarMensagem key={`${escolhido.id}-${cobranca?.id ?? cliente.id}-${pix}`} texto={texto} telefone={cliente.whatsapp} /> : <Empty title="Nenhum modelo cadastrado" />}
            </div>
          </div>
        )}
      </section>

      <section>
        <SectionTitle>Chave Pix usada nas mensagens</SectionTitle>
        <ActionForm action={salvarPix} submit="Salvar chave Pix" resetOnSuccess={false} className="flex flex-wrap items-end gap-3">
          <Field label="Chave Pix" name="pix" defaultValue={pix} placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória" className="min-w-[260px] flex-1 sm:max-w-[460px]" />
        </ActionForm>
        <p className="mt-2 text-xs text-stone">Fica guardada só no painel (acessível à equipe logada), não aparece no site.</p>
      </section>

      <section>
        <SectionTitle>Modelos de mensagem</SectionTitle>
        <p className="mb-4 max-w-[720px] text-sm text-graphite">
          Variáveis disponíveis: {VARIAVEIS.map((v) => `{${v}}`).join(" ")}. Elas são trocadas pelos dados do cliente e da cobrança.
        </p>
        <div className="mb-4">
          <Drawer label="Novo modelo">
            <ActionForm action={salvarModelo} submit="Salvar modelo">
              <CamposModelo />
            </ActionForm>
          </Drawer>
        </div>
        <ul>
          {modelos.map((m) => (
            <li key={m.id} className="border-b border-line py-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{m.titulo}</p>
                <Tag tone="muted">{CATEGORIAS_MODELO[m.categoria as keyof typeof CATEGORIAS_MODELO] ?? m.categoria}</Tag>
                {m.gatilho && <Tag tone="blue">{GATILHOS_MODELO[m.gatilho as keyof typeof GATILHOS_MODELO]}</Tag>}
              </div>
              <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-graphite">{m.texto}</p>
              <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto]">
                <Drawer label="Editar">
                  <ActionForm action={salvarModelo} submit="Salvar alterações" resetOnSuccess={false}>
                    <input type="hidden" name="id" value={m.id} />
                    <CamposModelo m={m} />
                  </ActionForm>
                </Drawer>
                <form action={excluirModelo} className="self-start">
                  <input type="hidden" name="id" value={m.id} />
                  <QuickAction label="Excluir" tone="danger" confirmar={`Excluir o modelo “${m.titulo}”?`} />
                </form>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function CamposModelo({ m }: { m?: Modelo }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Título" name="titulo" required defaultValue={m?.titulo} className="md:col-span-2" />
      <Select label="Categoria" name="categoria" required options={CATEGORIAS_MODELO} defaultValue={m?.categoria ?? "outro"} />
      <Select label="Sugerir automaticamente quando a cobrança estiver" name="gatilho" options={GATILHOS_MODELO} defaultValue={m?.gatilho} />
      <div className="md:col-span-2">
        <TextArea label="Texto da mensagem" name="texto" rows={8} defaultValue={m?.texto} required />
      </div>
    </div>
  );
}
