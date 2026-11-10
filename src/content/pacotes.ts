// PACOTES E PREÇOS
// ATENÇÃO: os valores abaixo são DE EXEMPLO. Trocar pelos valores reais antes de publicar.
// `preco` em reais (número). `aPartirDe: true` mostra "a partir de".

export type Pacote = {
  id: string;
  nome: string;
  preco: number;
  aPartirDe?: boolean;
  resumo: string;
  inclui: string[];
  destaque?: boolean;
};

export const PRECOS_SAO_EXEMPLO = true;

export const pacotes: Pacote[] = [
  {
    id: "landing",
    nome: "Landing page",
    preco: 1497,
    resumo: "Uma página de vendas para colocar na bio e nos anúncios.",
    inclui: [
      "Uma página com até 7 seções",
      "Botão de WhatsApp e formulário",
      "Textos revisados para vender",
      "SEO básico e Google Search Console",
      "Publicação no seu domínio",
    ],
  },
  {
    id: "site",
    nome: "Site completo",
    preco: 2997,
    resumo: "Site institucional para quem precisa explicar mais de um serviço.",
    inclui: [
      "Até 5 páginas",
      "Portfólio ou catálogo editável",
      "SEO por página e dados para o Google",
      "Formulário ligado ao seu e-mail ou CRM",
      "Publicação no seu domínio",
    ],
    destaque: true,
  },
  {
    id: "sistema",
    nome: "Sistema sob medida",
    preco: 6900,
    aPartirDe: true,
    resumo: "CRM, agenda, pedidos ou painel interno com login para a equipe.",
    inclui: [
      "Levantamento do processo atual",
      "Login com acesso por pessoa",
      "Banco de dados com backup",
      "Painel que funciona no celular",
      "Treinamento da equipe",
    ],
  },
];

export const adicional = {
  nome: "Identidade visual",
  preco: 990,
  texto: "Logo, paleta, fontes e guia de uso. Entra junto com qualquer pacote.",
};

export function formatBRL(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}
