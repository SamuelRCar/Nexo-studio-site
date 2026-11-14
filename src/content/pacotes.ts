// PACOTES E PREÇOS — editar só aqui. Valores em reais.
// `pix` = preço à vista no Pix. `parcelas` = parcelamento em 12x.

export type Pacote = {
  id: string;
  nome: string;
  resumo: string;
  pix: number;
  parcelas: { n: number; valor: number };
  inclui: string[];
  destaque?: boolean;
};

export const pacotes: Pacote[] = [
  {
    id: "site-basico",
    nome: "Site básico",
    resumo: "Um site simples para colocar na bio, nos anúncios e no Google.",
    pix: 1997,
    parcelas: { n: 12, valor: 200 },
    inclui: [
      "Site com até 7 seções",
      "Botão de WhatsApp e formulário de orçamento",
      "Textos revisados para vender",
      "SEO básico e Google Search Console",
      "Publicação no seu domínio",
    ],
  },
  {
    id: "site-crm",
    nome: "Site + CRM + painel",
    resumo: "O site e um painel com login para organizar clientes, cobranças e agenda.",
    pix: 2997,
    parcelas: { n: 12, valor: 280 },
    inclui: [
      "Tudo do site básico",
      "Painel com login para você e sua equipe",
      "Clientes, projetos, datas de cobrança e pagamentos",
      "Pedidos do formulário caem direto no painel",
      "Treinamento para usar o painel",
    ],
    destaque: true,
  },
];

export const extras = [
  {
    id: "nfc",
    nome: "Cartão ou chaveiro NFC",
    texto: "Encostou no celular, abre o seu site ou o seu WhatsApp.",
    precos: [{ valor: 25, depois: "cada" }],
    novidade: {
      titulo: "Plaquinha de avaliação NFC",
      texto: "O cliente encosta o celular e deixa a avaliação do seu negócio.",
    },
  },
  {
    id: "carrossel",
    nome: "Carrossel para Instagram",
    texto: "Post em carrossel com a identidade da sua marca.",
    precos: [
      { valor: 40, depois: "por post" },
      { antes: "5 por", valor: 120 },
    ],
  },
] as const;

/** Sem preço na tela: o cliente pede um orçamento. */
export const sobConsulta = [
  {
    id: "sistema",
    nome: "Sistema sob medida",
    texto: "CRM, agenda, pedidos ou painel do jeito que a sua operação funciona.",
    mensagem: "Olá, quero cotar um sistema sob medida.",
  },
  {
    id: "identidade",
    nome: "Identidade visual",
    texto: "Logo, cores e tipografia aplicados no site, no Instagram e nas propostas.",
    mensagem: "Olá, quero cotar uma identidade visual.",
  },
] as const;

export const menorPrecoPix = Math.min(...pacotes.map((p) => p.pix));

export function formatBRL(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}
