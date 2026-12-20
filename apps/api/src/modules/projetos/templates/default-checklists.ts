import type { TemplateType } from "@atrium/database";

export interface DefaultChecklistGroupTemplate {
  titulo: string;
  ordem: number;
  items: { titulo: string; ordem: number }[];
}

const COMPLETO_TEMPLATE: DefaultChecklistGroupTemplate[] = [
  {
    titulo: "Documentação Inicial",
    ordem: 0,
    items: [
      { titulo: "Contrato social / CNPJ atualizado", ordem: 0 },
      { titulo: "Documento de identificação do responsável legal", ordem: 1 },
      { titulo: "Matrícula ou comprovante de propriedade/posse", ordem: 2 },
      { titulo: "Procuração assinada (se aplicável)", ordem: 3 },
      { titulo: "ART / RRT de projeto registrada", ordem: 4 },
    ],
  },
  {
    titulo: "Levantamento Técnico",
    ordem: 1,
    items: [
      { titulo: "Levantamento arquitetônico in loco", ordem: 0 },
      { titulo: "Classificação da edificação e carga de incêndio", ordem: 1 },
      { titulo: "Cálculo de lotação e saídas de emergência", ordem: 2 },
      { titulo: "Dimensionamento de hidrantes / mangotinhos", ordem: 3 },
      { titulo: "Dimensionamento de sinalização e iluminação", ordem: 4 },
    ],
  },
  {
    titulo: "Elaboração de Pranchas e Memoriais",
    ordem: 2,
    items: [
      { titulo: "Planta de situação e implantação", ordem: 0 },
      { titulo: "Plantas baixas com medidas de segurança", ordem: 1 },
      { titulo: "Cortes, fachadas e detalhes isométricos", ordem: 2 },
      { titulo: "Memorial descritivo e quadros técnicos", ordem: 3 },
    ],
  },
  {
    titulo: "Protocolo e Acompanhamento CBMSE",
    ordem: 3,
    items: [
      { titulo: "Emissão e pagamento da taxa (DAE/GRU)", ordem: 0 },
      { titulo: "Conferência de assinaturas digitais", ordem: 1 },
      { titulo: "Protocolo no sistema do CBMSE", ordem: 2 },
      { titulo: "Acompanhamento da análise técnica", ordem: 3 },
      { titulo: "Entrega do projeto aprovado ao cliente", ordem: 4 },
    ],
  },
];

const SIMPLIFICADO_TEMPLATE: DefaultChecklistGroupTemplate[] = [
  {
    titulo: "Documentação Básica",
    ordem: 0,
    items: [
      { titulo: "CNPJ / CPF do responsável", ordem: 0 },
      { titulo: "Comprovante de endereço e área construída", ordem: 1 },
      { titulo: "Declaração de atendimento às normas", ordem: 2 },
      { titulo: "ART / RRT simplificada (quando exigido)", ordem: 3 },
    ],
  },
  {
    titulo: "Verificação de Medidas Básicas",
    ordem: 1,
    items: [
      { titulo: "Extintores portáteis dentro da validade", ordem: 0 },
      { titulo: "Sinalização de emergência e rotas de fuga", ordem: 1 },
      { titulo: "Iluminação de emergência instalada", ordem: 2 },
    ],
  },
  {
    titulo: "Protocolo Simplificado CBMSE",
    ordem: 2,
    items: [
      { titulo: "Envio da solicitação simplificada", ordem: 0 },
      { titulo: "Emissão do certificado / licença", ordem: 1 },
    ],
  },
];

const COMPLEMENTAR_TEMPLATE: DefaultChecklistGroupTemplate[] = [
  {
    titulo: "Referência do Processo Anterior",
    ordem: 0,
    items: [
      { titulo: "Cópia do processo anterior aprovado", ordem: 0 },
      { titulo: "Pranchas anteriores em DWG/PDF", ordem: 1 },
      { titulo: "Ofício ou notificação de exigência", ordem: 2 },
    ],
  },
  {
    titulo: "Adequação e Revisão",
    ordem: 1,
    items: [
      { titulo: "Memorial de alterações e ampliações", ordem: 0 },
      { titulo: "Atualização das pranchas com nuvens de revisão", ordem: 1 },
      { titulo: "ART / RRT complementar assinada", ordem: 2 },
    ],
  },
  {
    titulo: "Protocolo Complementar CBMSE",
    ordem: 2,
    items: [
      { titulo: "Protocolo do projeto complementar", ordem: 0 },
      { titulo: "Acompanhamento até aprovação final", ordem: 1 },
    ],
  },
];

export function getDefaultChecklistGroups(
  templateType: TemplateType,
): DefaultChecklistGroupTemplate[] {
  switch (templateType) {
    case "SIMPLIFICADO":
      return SIMPLIFICADO_TEMPLATE;
    case "COMPLEMENTAR":
      return COMPLEMENTAR_TEMPLATE;
    case "COMPLETO":
    default:
      return COMPLETO_TEMPLATE;
  }
}
