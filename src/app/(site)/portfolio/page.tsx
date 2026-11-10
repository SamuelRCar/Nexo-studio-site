import type { Metadata } from "next";
import { Portfolio } from "@/components/site/Sections";
import { getPortfolio } from "@/lib/portfolio";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Portfólio de sites e sistemas",
  description: "Sites, landing pages, sistemas sob medida e identidades visuais entregues pela NEXO.",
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
