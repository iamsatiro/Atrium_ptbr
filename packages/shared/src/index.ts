// ─── Core ───

export const ROLES = {
  OWNER: "owner",
  ADMIN: "admin",
  MEMBER: "member",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const DEFAULT_BRANDING = {
  primaryColor: "#006b68",
} as const;

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

// ─── Módulo: CRM ───

export const CLIENT_TYPES = ["PJ", "PF"] as const;
export type ClientType = (typeof CLIENT_TYPES)[number];

export const CLIENT_TYPE_LABELS: Record<ClientType, string> = {
  PJ: "Pessoa Jurídica",
  PF: "Pessoa Física",
};

// ─── Módulo: Financeiro ───

export const CONTRACT_STATUSES = [
  "RASCUNHO",
  "ATIVO",
  "CONCLUIDO",
  "CANCELADO",
] as const;

export type ContractStatus = (typeof CONTRACT_STATUSES)[number];

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  RASCUNHO: "Rascunho",
  ATIVO: "Ativo",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

// ─── Módulo: Projetos (PSCIP / CBMSE) ───

export const TEMPLATE_TYPES = [
  "COMPLETO",
  "SIMPLIFICADO",
  "COMPLEMENTAR",
] as const;

export type TemplateTypeValue = (typeof TEMPLATE_TYPES)[number];

export const TEMPLATE_TYPE_LABELS: Record<TemplateTypeValue, string> = {
  COMPLETO: "Completo",
  SIMPLIFICADO: "Simplificado",
  COMPLEMENTAR: "Complementar",
};

export const FILE_CATEGORIES = [
  "DOCUMENTOS",
  "PRANCHAS",
  "OFICIOS",
  "PROJETO_ANTERIOR",
] as const;

export type FileCategoryValue = (typeof FILE_CATEGORIES)[number];

export const FILE_CATEGORY_LABELS: Record<FileCategoryValue, string> = {
  DOCUMENTOS: "Documentos",
  PRANCHAS: "Pranchas",
  OFICIOS: "Ofícios",
  PROJETO_ANTERIOR: "Projeto Anterior",
};

export const FILE_UPLOADERS = ["INTERNO", "CLIENTE"] as const;
export type FileUploaderValue = (typeof FILE_UPLOADERS)[number];

export const FILE_UPLOADER_LABELS: Record<FileUploaderValue, string> = {
  INTERNO: "Interno",
  CLIENTE: "Cliente",
};

export const PROJECT_INTERNAL_STATUSES = [
  "EM_ELABORACAO",
  "REVISAO_INTERNA",
  "PROTOCOLADO_CBMSE",
  "EM_EXIGENCIA",
  "APROVADO",
  "ARQUIVADO",
] as const;

export type ProjectInternalStatus = (typeof PROJECT_INTERNAL_STATUSES)[number];

export const PROJECT_INTERNAL_STATUS_LABELS: Record<ProjectInternalStatus, string> = {
  EM_ELABORACAO: "Em Elaboração",
  REVISAO_INTERNA: "Revisão Interna",
  PROTOCOLADO_CBMSE: "Protocolado no CBMSE",
  EM_EXIGENCIA: "Em Exigência",
  APROVADO: "Aprovado",
  ARQUIVADO: "Arquivado",
};

export const PROJECT_CLIENT_STATUSES = [
  "AGUARDANDO_DOCUMENTOS",
  "EM_ANDAMENTO",
  "EM_ANALISE_CBMSE",
  "PENDENTE_CLIENTE",
  "APROVADO",
  "CONCLUIDO",
] as const;

export type ProjectClientStatus = (typeof PROJECT_CLIENT_STATUSES)[number];

export const PROJECT_CLIENT_STATUS_LABELS: Record<ProjectClientStatus, string> = {
  AGUARDANDO_DOCUMENTOS: "Aguardando Documentos",
  EM_ANDAMENTO: "Em Andamento",
  EM_ANALISE_CBMSE: "Em Análise no CBMSE",
  PENDENTE_CLIENTE: "Pendente Cliente",
  APROVADO: "Aprovado",
  CONCLUIDO: "Concluído",
};

export const SERVICOS_DISPONIVEIS = [
  "PSCIP",
  "CLCB",
  "AVCB",
  "Laudo Técnico",
  "ART / RRT",
  "Brigada de Incêndio",
  "Sinalização e Iluminação",
  "Hidrantes",
  "Alarme e Detecção",
  "SPDA",
  "CMAR",
  "Pressurização de Escada",
] as const;

export type ServicoDisponivel = (typeof SERVICOS_DISPONIVEIS)[number];

export interface DatasCBMSE {
  dataProtocolo?: string | null;
  dataAnalise?: string | null;
  dataExigencia?: string | null;
  dataReanalise?: string | null;
  dataAprovacao?: string | null;
  dataVistoria?: string | null;
  dataEmissaoAVCB?: string | null;
  validadeAVCB?: string | null;
}
