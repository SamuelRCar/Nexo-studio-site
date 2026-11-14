import { Hero } from "@/components/site/Hero";
import { Marquee } from "@/components/site/Marquee";
import { Servicos, Pacotes, Perguntas } from "@/components/site/Sections";
import { Vitrine } from "@/components/site/Vitrine";
import { Processo } from "@/components/site/Processo";
import { Contato } from "@/components/site/Contato";
import { JsonLd } from "@/components/site/JsonLd";
import { getPortfolio } from "@/lib/portfolio";

export const revalidate = 300; // portfólio do CRM atualiza a cada 5 min

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const casos = await getPortfolio();
  return (
    <>
      <JsonLd />
      <Hero />
      <Marquee />
      <Servicos />
      <Vitrine casos={casos.slice(0, 6)} />
      <Processo />
      <Pacotes />
      <Perguntas />
      <Contato />
    </>
  );
}
