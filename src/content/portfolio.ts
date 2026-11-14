// Exemplos de sites mostrados em "Projetos entregues".
// As imagens são geradas de web/mockups/* com `npm run mockups`.
// Quando o CRM tiver projetos marcados "mostrar no site", eles substituem esta lista (lib/portfolio.ts).

export type Caso = {
  slug: string;
  titulo: string;
  /** Ex.: "Restaurante", "Loja de roupas", "Advocacia". */
  tipo: string;
  resumo: string;
  /** Captura desktop (16:10). */
  imagem: string;
  /** Captura de celular (390×844), quando existir. */
  imagemMobile?: string | null;
  link?: string | null;
};

export const portfolioReserva: Caso[] = [
  {
    slug: "brasa-e-sal",
    titulo: "Brasa & Sal",
    tipo: "Churrascaria",
    resumo: "Cardápio, rodízio e reserva de mesa pelo WhatsApp, com a cara do fogo de chão.",
    imagem: "/exemplos/brasa-e-sal-desktop.webp",
    imagemMobile: "/exemplos/brasa-e-sal-mobile.webp",
  },
  {
    slug: "atelier-mare",
    titulo: "Atelier Maré",
    tipo: "Loja de roupas",
    resumo: "Vitrine de coleção com preços à vista e botão direto para comprar.",
    imagem: "/exemplos/atelier-mare-desktop.webp",
    imagemMobile: "/exemplos/atelier-mare-mobile.webp",
  },
  {
    slug: "ferraz-e-lima",
    titulo: "Ferraz & Lima Advogados",
    tipo: "Advocacia",
    resumo: "Áreas de atuação, como é o primeiro contato e agendamento de consulta.",
    imagem: "/exemplos/ferraz-e-lima-desktop.webp",
    imagemMobile: "/exemplos/ferraz-e-lima-mobile.webp",
  },
  {
    slug: "casa-vero",
    titulo: "Casa Vero",
    tipo: "Restaurante",
    resumo: "Cardápio por categoria e reservas, num site que combina com a cozinha.",
    imagem: "/exemplos/casa-vero-desktop.webp",
    imagemMobile: "/exemplos/casa-vero-mobile.webp",
  },
  {
    slug: "rua-sete",
    titulo: "Rua Sete",
    tipo: "Loja de roupas",
    resumo: "Loja de streetwear com lançamentos, frete grátis em destaque e compra rápida.",
    imagem: "/exemplos/rua-sete-desktop.webp",
    imagemMobile: "/exemplos/rua-sete-mobile.webp",
  },
  {
    slug: "helena-assis",
    titulo: "Dra. Helena Assis",
    tipo: "Advocacia",
    resumo: "Direito de família com apresentação acolhedora e primeira conversa online.",
    imagem: "/exemplos/helena-assis-desktop.webp",
    imagemMobile: "/exemplos/helena-assis-mobile.webp",
  },
];
