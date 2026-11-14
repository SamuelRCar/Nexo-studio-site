// Dados fixos do negócio. Trocar aqui reflete no site inteiro (nav, rodapé, SEO, WhatsApp).
export const site = {
  name: "NEXO",
  // Sem domínio próprio ainda: definir NEXT_PUBLIC_SITE_URL na Vercel quando comprar o domínio.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  city: "Araxá",
  state: "MG",
  region: "Alto Paranaíba",
  whatsapp: "5538999340966",
  whatsappLabel: "(38) 99934-0966",
  description:
    "Criação de sites, sistemas sob medida e identidade visual para pequenas empresas. Estúdio em Araxá, MG, atendendo clientes de todo o Brasil.",
} as const;

export function whatsappLink(message = "Olá, vim pelo site da NEXO e quero um orçamento.") {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}
