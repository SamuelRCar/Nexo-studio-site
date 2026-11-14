import { site } from "@/lib/site";
import { faq, servicos } from "@/content/home";
import { pacotes, extras } from "@/content/pacotes";

export function JsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        "@id": `${site.url}/#negocio`,
        name: "NEXO",
        url: site.url,
        logo: `${site.url}/icon.svg`,
        image: `${site.url}/opengraph-image`,
        description: site.description,
        telephone: `+${site.whatsapp}`,
        areaServed: [
          { "@type": "City", name: site.city },
          { "@type": "Country", name: "Brasil" },
        ],
        address: {
          "@type": "PostalAddress",
          addressLocality: site.city,
          addressRegion: site.state,
          addressCountry: "BR",
        },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Serviços",
          itemListElement: [
            ...pacotes.map((p) => ({
              "@type": "Offer",
              name: p.nome,
              description: p.resumo,
              price: p.pix,
              priceCurrency: "BRL",
            })),
            ...extras.map((e) => ({
              "@type": "Offer",
              name: e.nome,
              description: e.texto,
              price: e.precos[0].valor,
              priceCurrency: "BRL",
            })),
          ],
        },
        knowsAbout: servicos.map((s) => s.titulo),
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      // conteúdo estático do próprio código, sem entrada de usuário
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
