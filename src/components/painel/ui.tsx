import Link from "next/link";
import type { Situacao } from "@/lib/financeiro";
import { rotuloSituacao } from "@/lib/financeiro";

export const inputCls =
  "mt-1.5 block min-h-11 w-full border border-line bg-white px-3 text-[15px] text-ink outline-none transition-colors focus:border-cobalt";

export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-4 border-b border-ink pb-5 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.025em] md:text-[34px]">{title}</h1>
        {sub && <p className="mt-1 text-graphite">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </header>
  );
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required,
  placeholder,
  className,
  inputMode,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number | null;
  required?: boolean;
  placeholder?: string;
  className?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  hint?: string;
}) {
  const id = `f-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {!required && <span className="font-normal text-stone"> (opcional)</span>}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        inputMode={inputMode}
        defaultValue={defaultValue ?? ""}
        required={required}
        placeholder={placeholder}
        className={inputCls}
      />
      {hint && <p className="mt-1 text-xs text-stone">{hint}</p>}
    </div>
  );
}

export function Select({
  label,
  name,
  options,
  defaultValue,
  required,
  className,
  empty,
}: {
  label: string;
  name: string;
  options: Record<string, string> | [string, string][];
  defaultValue?: string | null;
  required?: boolean;
  className?: string;
  empty?: string;
}) {
  const id = `f-${name}`;
  const list = Array.isArray(options) ? options : Object.entries(options);
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {!required && <span className="font-normal text-stone"> (opcional)</span>}
      </label>
      <select id={id} name={name} defaultValue={defaultValue ?? ""} required={required} className={inputCls}>
        {(empty || !required) && <option value="">{empty ?? "—"}</option>}
        {list.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TextArea({ label, name, defaultValue, rows = 3, className, required }: { label: string; name: string; defaultValue?: string | null; rows?: number; className?: string; required?: boolean }) {
  return (
    <div className={className}>
      <label htmlFor={`f-${name}`} className="text-sm font-semibold">
        {label}{!required && <span className="font-normal text-stone"> (opcional)</span>}
      </label>
      <textarea id={`f-${name}`} name={name} rows={rows} required={required} defaultValue={defaultValue ?? ""} className={`${inputCls} py-2`} />
    </div>
  );
}

/** Formulário que abre no lugar (sem modal). */
export function Drawer({ label, children, open }: { label: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group border border-line bg-white" open={open}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold [&::-webkit-details-marker]:hidden">
        {label}
        <span className="relative h-3 w-3 transition-transform duration-200 group-open:rotate-45" aria-hidden="true">
          <span className="absolute left-0 top-1/2 h-0.5 w-3 -translate-y-1/2 bg-ink" />
          <span className="absolute left-1/2 top-0 h-3 w-0.5 -translate-x-1/2 bg-ink" />
        </span>
      </summary>
      <div className="border-t border-line p-4">{children}</div>
    </details>
  );
}

const tons: Record<Situacao["tipo"], string> = {
  atrasada: "bg-alert text-white",
  hoje: "bg-cobalt text-white",
  em_breve: "border border-cobalt text-cobalt",
  a_vencer: "border border-line text-graphite",
  paga: "bg-ok text-white",
  cancelada: "border border-line text-stone line-through",
};

export function SituacaoBadge({ s }: { s: Situacao }) {
  return (
    <span className={`inline-flex min-h-6 items-center whitespace-nowrap px-2 font-mono text-xs ${tons[s.tipo]}`}>
      {rotuloSituacao(s)}
    </span>
  );
}

export function Tag({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "blue" | "green" | "muted" }) {
  const c = {
    neutral: "border-ink text-ink",
    blue: "border-cobalt text-cobalt",
    green: "border-ok text-ok",
    muted: "border-line text-stone",
  }[tone];
  return <span className={`inline-flex min-h-6 items-center whitespace-nowrap border px-2 font-mono text-xs ${c}`}>{children}</span>;
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="border border-dashed border-line px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-[420px] text-sm text-graphite">{children}</div>}
    </div>
  );
}

export function SectionTitle({ children, href, linkLabel }: { children: React.ReactNode; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4 border-b border-line pb-2">
      <h2 className="text-lg font-bold tracking-[-0.01em]">{children}</h2>
      {href && (
        <Link href={href} className="link-draw text-sm text-graphite">
          {linkLabel ?? "Ver tudo"}
        </Link>
      )}
    </div>
  );
}

export function zapLink(numero?: string | null) {
  if (!numero) return null;
  const d = numero.replace(/\D/g, "");
  return d.length >= 10 ? `https://wa.me/${d.startsWith("55") ? d : `55${d}`}` : null;
}
