"use client";

import { useState } from "react";
import { zapComTexto } from "@/lib/mensagens";

/** Mensagem pronta: editável, com Copiar e Abrir no WhatsApp. O texto editado é o que sai. */
export function CopiarMensagem({ texto, telefone }: { texto: string; telefone?: string | null }) {
  const [valor, setValor] = useState(texto);
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor);
    } catch {
      // sem permissão de área de transferência: seleciona para copiar à mão
      const el = document.getElementById("mensagem-pronta") as HTMLTextAreaElement | null;
      el?.select();
      document.execCommand("copy");
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div>
      <label htmlFor="mensagem-pronta" className="text-sm font-semibold">
        Mensagem <span className="font-normal text-stone">(pode editar antes de copiar)</span>
      </label>
      <textarea
        id="mensagem-pronta"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        rows={9}
        className="mt-1.5 block w-full border border-line bg-white p-3 text-[15px] leading-relaxed outline-none focus:border-cobalt"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={copiar} className="btn btn-primary min-h-11 px-5 text-[15px]">
          Copiar mensagem
        </button>
        <a href={zapComTexto(telefone, valor)} target="_blank" rel="noopener" className="btn btn-ghost min-h-11 px-5 text-[15px]">
          Abrir no WhatsApp
        </a>
        <span role="status" className="text-sm text-ok">{copiado ? "Copiado!" : ""}</span>
      </div>
    </div>
  );
}
