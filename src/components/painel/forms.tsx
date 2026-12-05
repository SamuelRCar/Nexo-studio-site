// Grupos de campos reaproveitados entre "novo" e "editar".
import { Field, Select, TextArea } from "./ui";
import { FORMAS, TIPOS, STATUS_PROJETO, SITUACAO_CLIENTE } from "@/lib/painel/schemas";

type Cliente = Partial<Record<"empresa" | "contato_nome" | "whatsapp" | "email" | "instagram" | "cidade" | "notas" | "link_site" | "link_crm" | "cpf_cnpj" | "situacao", string | null>> & {
  mensalidade_valor?: string | number | null; mensalidade_dia?: number | null; mensalidade_ativa?: boolean;
};

export function ClienteFields({ c = {} }: { c?: Cliente }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Empresa" name="empresa" required defaultValue={c.empresa} />
      <Field label="Nome do contato" name="contato_nome" defaultValue={c.contato_nome} />
      <Field label="CPF / CNPJ" name="cpf_cnpj" inputMode="numeric" defaultValue={c.cpf_cnpj} placeholder="Para emissão de nota e contabilidade" />
      <Select label="Situação" name="situacao" required options={SITUACAO_CLIENTE} defaultValue={c.situacao ?? "ativo"} />
      <Field label="WhatsApp" name="whatsapp" type="tel" inputMode="tel" defaultValue={c.whatsapp} placeholder="(38) 99999-0000" />
      <Field label="E-mail" name="email" type="email" defaultValue={c.email} />
      <Field label="Instagram" name="instagram" defaultValue={c.instagram} placeholder="@empresa" />
      <Field label="Cidade" name="cidade" defaultValue={c.cidade} />
      <fieldset className="border border-line p-4 md:col-span-2">
        <legend className="px-1 text-sm font-semibold">Site, CRM e mensalidade</legend>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Link do site do cliente" name="link_site" type="url" defaultValue={c.link_site} placeholder="https://" />
          <Field label="Link do CRM / painel do cliente" name="link_crm" type="url" defaultValue={c.link_crm} placeholder="https://" />
          <Field label="Valor da mensalidade (R$)" name="mensalidade_valor" inputMode="decimal" defaultValue={c.mensalidade_valor != null ? String(c.mensalidade_valor).replace(".", ",") : ""} placeholder="80,00" />
          <Field label="Dia da cobrança (1 a 31)" name="mensalidade_dia" type="number" inputMode="numeric" defaultValue={c.mensalidade_dia} placeholder="10" hint="Em meses mais curtos, cobra no último dia do mês." />
        </div>
        <label className="mt-3 flex min-h-11 items-center gap-3">
          <input type="checkbox" name="mensalidade_ativa" defaultChecked={c.mensalidade_ativa} className="h-5 w-5 accent-[#2F5FE3]" />
          <span>Cobrar mensalidade deste cliente</span>
        </label>
      </fieldset>
      <TextArea label="Notas" name="notas" defaultValue={c.notas} className="md:col-span-2" />
    </div>
  );
}

type Projeto = {
  titulo?: string; tipo?: string; status?: string; valor?: string | number | null; data_fechamento?: string | null;
  data_entrega?: string | null; forma_pagamento?: string | null; parcelas?: number | null; link_site?: string | null;
  notas?: string | null; mostrar_no_site?: boolean; resumo_publico?: string | null; capa_url?: string | null;
};

export function ProjetoFields({ p = {}, completo = true }: { p?: Projeto; completo?: boolean }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Nome do projeto" name="titulo" required defaultValue={p.titulo} className="md:col-span-2" />
        <Select label="Serviço prestado" name="tipo" required options={TIPOS} defaultValue={p.tipo} empty="Escolha" />
        <Select label="Status" name="status" required options={STATUS_PROJETO} defaultValue={p.status ?? "proposta"} />
        <Field
          label="Valor do contrato (R$)"
          name="valor"
          inputMode="decimal"
          defaultValue={p.valor != null ? String(p.valor).replace(".", ",") : ""}
          placeholder="1.497,00"
        />
        <Field label="Fechamento do contrato" name="data_fechamento" type="date" defaultValue={p.data_fechamento} />
        <Field label="Entrega prevista" name="data_entrega" type="date" defaultValue={p.data_entrega} />
        <Select label="Forma de pagamento" name="forma_pagamento" options={FORMAS} defaultValue={p.forma_pagamento} />
        <Field label="Parcelas" name="parcelas" type="number" inputMode="numeric" defaultValue={p.parcelas} />
        <Field label="Link do site entregue" name="link_site" type="url" defaultValue={p.link_site} placeholder="https://" className="md:col-span-3" />
        <TextArea label="Notas internas" name="notas" defaultValue={p.notas} className="md:col-span-3" />
      </div>
      {completo && (
        <fieldset className="border border-line p-4">
          <legend className="px-1 text-sm font-semibold">Vitrine no site</legend>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" name="mostrar_no_site" defaultChecked={p.mostrar_no_site} className="h-5 w-5 accent-[#2F5FE3]" />
            <span>Mostrar no portfólio do site (só aparece quando o status for &ldquo;Entregue&rdquo;)</span>
          </label>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <Field label="Resumo público (até 200 caracteres)" name="resumo_publico" defaultValue={p.resumo_publico} />
            <Field label="Imagem de capa (link https)" name="capa_url" type="url" defaultValue={p.capa_url} placeholder="https://…/capa.jpg" />
          </div>
        </fieldset>
      )}
    </div>
  );
}
