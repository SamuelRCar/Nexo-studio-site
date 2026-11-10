import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacidade",
  description: "Como a NEXO usa os dados enviados pelo formulário de orçamento.",
  alternates: { canonical: "/privacidade" },
};

export default function Privacidade() {
  return (
    <article className="wrap max-w-[760px] py-20">
      <p className="label">Política de privacidade</p>
      <h1 className="mt-4 text-[40px] font-bold leading-[1.05] tracking-[-0.03em]">Como usamos seus dados</h1>
      <div className="mt-10 space-y-6 text-lg leading-relaxed text-graphite">
        <p>
          Quando você envia o pedido de orçamento, guardamos nome, WhatsApp, o tipo de projeto e a mensagem, se
          houver. Usamos esses dados só para responder ao seu pedido e acompanhar a proposta.
        </p>
        <p>
          Não vendemos nem compartilhamos seus dados. Eles ficam em um banco de dados com acesso restrito à
          equipe da NEXO. Para proteger o formulário contra robôs, guardamos também um código anônimo derivado
          do seu endereço de internet, sem o endereço em si.
        </p>
        <p>
          Você pode pedir a correção ou a exclusão dos seus dados a qualquer momento pelo WhatsApp{" "}
          {site.whatsappLabel}, como garante a Lei Geral de Proteção de Dados (Lei 13.709/2018).
        </p>
      </div>
    </article>
  );
}
