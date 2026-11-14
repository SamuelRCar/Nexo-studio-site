import type { Metadata } from "next";
import { Portfolio } from "@/components/site/Portfolio";
import { getPortfolio } from "@/lib/portfolio";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Portfólio de sites e sistemas",
  description: "Exemplos de sites para restaurantes, lojas de roupa e advocacia criados pela NEXO.",
  alternates: { canonical: "/portfolio" },
};

export default async function PortfolioPage() {
  const casos = await getPortfolio();
  return (
    <div className="pt-4">
      <h1 className="sr-only">Portfólio da NEXO</h1>
      <Portfolio casos={casos} />
    </div>
  );
}
