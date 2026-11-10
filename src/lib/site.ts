// Dados fixos do negócio. Trocar aqui reflete no site inteiro (nav, rodapé, SEO, WhatsApp).
export const site = {
  name: "NEXO",
  // Sem domínio próprio ainda: definir NEXT_PUBLIC_SITE_URL na Vercel quando comprar o domínio.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  city: "Montes Claros",
  state: "MG",
  region: "Norte de Minas",
  whatsapp: "5538999340966",
  whatsappLabel: "(38) 99934-0966",
  description:
    "Criação de sites, landing pages, sistemas sob medida e identidade visual para pequenas empresas. Estúdio em Montes Claros, MG, atendendo todo o Brasil.",
} as const;

export function whatsappLink(message = "Olá, vim pelo site da NEXO e quero um orçamento.") {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}
