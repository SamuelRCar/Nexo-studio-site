// Checklists prontos por serviço. Ao aplicar, viram tarefas do projeto (editáveis).
export const CHECKLISTS: Record<string, string[]> = {
  landing: [
    "Briefing e materiais do cliente (logo, cores, textos, fotos)",
    "Textos revisados",
    "Design aprovado pelo cliente",
    "Site desenvolvido",
    "Botão de WhatsApp e formulário testados",
    "Domínio apontado e site publicado",
    "SEO básico e Google Search Console",
    "Treinamento e entrega",
  ],
  site: [
    "Briefing e materiais do cliente (logo, cores, textos, fotos)",
    "Mapa de páginas aprovado",
    "Textos revisados",
    "Design aprovado pelo cliente",
    "Site desenvolvido",
    "Formulário, WhatsApp e painel testados",
    "Domínio apontado e site publicado",
    "SEO básico e Google Search Console",
    "Treinamento e entrega",
  ],
  sistema: [
    "Levantamento do que o cliente precisa",
    "Orçamento e escopo aprovados",
    "Protótipo das telas aprovado",
    "Banco de dados e login",
    "Telas principais desenvolvidas",
    "Testes com dados reais",
    "Publicação e acessos criados",
    "Treinamento e entrega",
  ],
  identidade: [
    "Briefing e referências",
    "Proposta de logo (2 caminhos)",
    "Ajustes e escolha final",
    "Cores e tipografia definidas",
    "Aplicações (Instagram, assinatura, proposta)",
    "Arquivos finais entregues",
  ],
};

export function checklistDoTipo(tipo: string) {
  return CHECKLISTS[tipo] ?? CHECKLISTS.site;
}
