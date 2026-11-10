"use client";

import { useRef } from "react";

export function LeadStatusSelect({
  id,
  status,
  options,
  action,
}: {
  id: string;
  status: string;
  options: Record<string, string>;
  action: (f: FormData) => Promise<void>;
}) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form ref={ref} action={action}>
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`st-${id}`}>Situação do lead</label>
      <select
        id={`st-${id}`}
        name="status"
        defaultValue={status}
        onChange={() => ref.current?.requestSubmit()}
        className="min-h-9 border border-line bg-white px-2 text-sm"
      >
        {Object.entries(options).map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </form>
  );
}
