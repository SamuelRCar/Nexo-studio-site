// Portfólio de reserva: projetos da própria NEXO.
// Quando o CRM estiver ligado, os projetos marcados "mostrar no site" substituem esta lista.

export type Caso = {
  slug: string;
  titulo: string;
  tipo: string;
  resumo: string;
  imagem: string;
  link?: string | null;
};

export const portfolioReserva: Caso[] = [
  {
    slug: "casaconta",
    titulo: "CasaConta",
    tipo: "App web",
    resumo: "Finanças da casa em uma tela: quanto sobra no mês, contas que vencem e metas.",
    imagem: "/work/mobile.png",
  },
  {
    slug: "proximo",
    titulo: "Próximo",
    tipo: "Sistema / CRM",
    resumo: "Funil de vendas para pequenos negócios, com valor por etapa e alerta de cliente sem contato.",
    imagem: "/work/saas.png",
  },
  {
    slug: "identidade-nexo",
    titulo: "Identidade NEXO",
    tipo: "Identidade visual",
    resumo: "Símbolo em grade, paleta azul cobalto e papelaria aplicada em propostas.",
    imagem: "/work/stationery.png",
  },
];
