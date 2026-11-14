// Exemplos de sites mostrados em "Projetos entregues".
// As imagens são a PÁGINA INTEIRA de cada site, geradas de web/mockups/* com `npm run mockups`
// (que também grava src/content/exemplos.generated.json com o tamanho real de cada uma).
// Quando o CRM tiver projetos marcados "mostrar no site", eles substituem esta lista (lib/portfolio.ts).
import tamanhos from "./exemplos.generated.json";

export type Dimensao = { w: number; h: number };

export type Caso = {
  slug: string;
  titulo: string;
  /** Ex.: "Churrascaria", "Loja de roupas", "Advocacia". */
  tipo: string;
  resumo: string;
  /** Captura desktop (página inteira, 1440 de largura). */
  imagem: string;
  /** Captura de celular (página inteira, 390 de largura em 2x). */
  imagemMobile?: string | null;
  /** Tamanho real das imagens; sem isso a vitrine mostra só o topo, sem rolar por dentro. */
  tamanho?: { desktop?: Dimensao; mobile?: Dimensao };
  link?: string | null;
};

type Slug = keyof typeof tamanhos;
const t = (slug: Slug) => tamanhos[slug] as { desktop: Dimensao; mobile: Dimensao };

export const portfolioReserva: Caso[] = [
  {
    slug: "brasa-e-sal",
    titulo: "Brasa & Sal",
    tipo: "Churrascaria",
    resumo: "Fogo de chão em tela cheia, cardápio com fotos, rodízio em destaque e reserva pelo WhatsApp.",
    imagem: "/exemplos/brasa-e-sal-desktop.webp",
    imagemMobile: "/exemplos/brasa-e-sal-mobile.webp",
    tamanho: t("brasa-e-sal"),
  },
  {
    slug: "atelier-mare",
    titulo: "Atelier Maré",
    tipo: "Loja de roupas",
    resumo: "Lookbook editorial, peças com cores e preços e botão de compra em cada produto.",
    imagem: "/exemplos/atelier-mare-desktop.webp",
    imagemMobile: "/exemplos/atelier-mare-mobile.webp",
    tamanho: t("atelier-mare"),
  },
  {
    slug: "ferraz-e-lima",
    titulo: "Ferraz & Lima Advogados",
    tipo: "Advocacia",
    resumo: "Áreas de atuação, equipe, como é o primeiro contato e agendamento de consulta.",
    imagem: "/exemplos/ferraz-e-lima-desktop.webp",
    imagemMobile: "/exemplos/ferraz-e-lima-mobile.webp",
    tamanho: t("ferraz-e-lima"),
  },
  {
    slug: "casa-vero",
    titulo: "Casa Vero",
    tipo: "Restaurante",
    resumo: "Cozinha autoral com cardápio por categoria, carta de vinhos e reservas.",
    imagem: "/exemplos/casa-vero-desktop.webp",
    imagemMobile: "/exemplos/casa-vero-mobile.webp",
    tamanho: t("casa-vero"),
  },
  {
    slug: "rua-sete",
    titulo: "Rua Sete",
    tipo: "Loja de roupas",
    resumo: "Streetwear com contagem para o próximo lançamento, grade de produtos e frete em destaque.",
    imagem: "/exemplos/rua-sete-desktop.webp",
    imagemMobile: "/exemplos/rua-sete-mobile.webp",
    tamanho: t("rua-sete"),
  },
  {
    slug: "helena-assis",
    titulo: "Dra. Helena Assis",
    tipo: "Advocacia",
    resumo: "Direito de família com apresentação acolhedora, passo a passo do atendimento e primeira conversa online.",
    imagem: "/exemplos/helena-assis-desktop.webp",
    imagemMobile: "/exemplos/helena-assis-mobile.webp",
    tamanho: t("helena-assis"),
  },
];
