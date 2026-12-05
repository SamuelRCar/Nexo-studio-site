// Campos reaproveitados nas telas de Contabilidade.
import { inputCls } from "./ui";

export type ContaOpt = { id: string; codigo: string; nome: string; grupo: string; dre_linha: string | null };
export type CentroOpt = { id: string; codigo: string; nome: string };

/** Conta do plano de contas, agrupada por grupo (Custos, Despesas Operacionais…). */
export function SelectConta({
  contas, name = "account_id", label = "Conta", defaultValue, required = true, className,
}: { contas: ContaOpt[]; name?: string; label?: string; defaultValue?: string | null; required?: boolean; className?: string }) {
  const grupos = new Map<string, ContaOpt[]>();
  contas.forEach((c) => grupos.set(c.grupo, [...(grupos.get(c.grupo) ?? []), c]));
  return (
    <div className={className}>
      <label htmlFor={`f-${name}`} className="text-sm font-semibold">{label}</label>
      <select id={`f-${name}`} name={name} required={required} defaultValue={defaultValue ?? ""} className={inputCls}>
        <option value="">Escolha a conta</option>
        {[...grupos.entries()].map(([g, itens]) => (
          <optgroup key={g} label={g}>
            {itens.map((c) => (
              <option key={c.id} value={c.id}>{c.codigo} · {c.nome}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

export function SelectCentro({
  centros, name = "cost_center_id", label = "Centro de custo", defaultValue, className,
}: { centros: CentroOpt[]; name?: string; label?: string; defaultValue?: string | null; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={`f-${name}`} className="text-sm font-semibold">
        {label} <span className="font-normal text-stone">(opcional)</span>
      </label>
      <select id={`f-${name}`} name={name} defaultValue={defaultValue ?? ""} className={inputCls}>
        <option value="">—</option>
        {centros.map((c) => (
          <option key={c.id} value={c.id}>{c.nome}</option>
        ))}
      </select>
    </div>
  );
}
