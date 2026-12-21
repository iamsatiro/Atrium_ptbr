// ─── Core ───

export const ROLES = {
  OWNER: "owner",
  ADMIN: "admin",
  MEMBER: "member",
  CLIENTE: "CLIENTE",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const DEFAULT_BRANDING = {
  primaryColor: "#006b68",
} as const;

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

// ─── Módulo: Usuários & Permissões ───

export const APP_MODULES = [
  "dashboard",
  "projetos",
  "crm",
  "financeiro",
  "cadastros",
  "usuarios",
] as const;

export type AppModuleKey = (typeof APP_MODULES)[number];

export const APP_MODULE_LABELS: Record<AppModuleKey, string> = {
  dashboard: "Visão Geral",
  projetos: "Projetos",
  crm: "CRM",
  financeiro: "Financeiro",
  cadastros: "Cadastros",
  usuarios: "Usuários & Acessos",
};

export const ACCESS_LEVELS = ["NONE", "VIEW", "EDIT", "ADMIN"] as const;
export type AccessLevel = (typeof ACCESS_LEVELS)[number];

export const ACCESS_LEVEL_LABELS: Record<AccessLevel, string> = {
  NONE: "Sem acesso",
  VIEW: "Visualizar",
  EDIT: "Editar",
  ADMIN: "Admin",
};

export type ModulePermissionsMap = Record<AppModuleKey, AccessLevel>;

const ACCESS_LEVEL_SET = new Set<string>(ACCESS_LEVELS);

export function resolveEffectivePermissions(
  role: string,
  groupPermissions?: Partial<Record<string, AccessLevel>> | null,
  customPermissions?: Partial<Record<string, AccessLevel>> | null,
  accessMode?: string | null,
): ModulePermissionsMap {
  if (role === "owner") {
    return {
      dashboard: "ADMIN",
      projetos: "ADMIN",
      crm: "ADMIN",
      financeiro: "ADMIN",
      cadastros: "ADMIN",
      usuarios: "ADMIN",
    };
  }

  const base: ModulePermissionsMap =
    role === "admin"
      ? {
          dashboard: "ADMIN",
          projetos: "ADMIN",
          crm: "ADMIN",
          financeiro: "ADMIN",
          cadastros: "ADMIN",
          usuarios: "ADMIN",
        }
      : {
          dashboard: "VIEW",
          projetos: "EDIT",
          crm: "EDIT",
          financeiro: "NONE",
          cadastros: "NONE",
          usuarios: "NONE",
        };

  const overlay =
    accessMode === "INDIVIDUAL" ? customPermissions : groupPermissions;

  if (overlay && typeof overlay === "object") {
    for (const mod of APP_MODULES) {
      const val = overlay[mod];
      if (typeof val === "string" && ACCESS_LEVEL_SET.has(val)) {
        base[mod] = val as AccessLevel;
      }
    }
  }

  return base;
}

// ─── Módulo: CRM ───

export const CLIENT_TYPES = ["PJ", "PF"] as const;
export type ClientType = (typeof CLIENT_TYPES)[number];

export const CLIENT_TYPE_LABELS: Record<ClientType, string> = {
  PJ: "Pessoa Jurídica",
  PF: "Pessoa Física",
};

export const CLIENT_CONTACT_ROLES = [
  "SUPERVISOR",
  "ENCARREGADO",
  "PROCURADOR",
  "OUTRO",
] as const;

export type ClientContactRoleValue = (typeof CLIENT_CONTACT_ROLES)[number];

export const CLIENT_CONTACT_ROLE_LABELS: Record<ClientContactRoleValue, string> = {
  SUPERVISOR: "Supervisor",
  ENCARREGADO: "Encarregado",
  PROCURADOR: "Procurador",
  OUTRO: "Outro",
};

export const CRM_LEAD_STATUSES = [
  "NOVO",
  "CONTATADO",
  "QUALIFICADO",
  "PERDIDO",
  "CONVERTIDO",
] as const;

export type CrmLeadStatusValue = (typeof CRM_LEAD_STATUSES)[number];

export const CRM_LEAD_STATUS_LABELS: Record<CrmLeadStatusValue, string> = {
  NOVO: "Novo",
  CONTATADO: "Contatado",
  QUALIFICADO: "Qualificado",
  PERDIDO: "Perdido",
  CONVERTIDO: "Convertido",
};

export const CRM_OPPORTUNITY_STAGES = [
  "PROSPECCAO",
  "QUALIFICACAO",
  "PROPOSTA",
  "NEGOCIACAO",
  "FECHADO_GANHO",
  "FECHADO_PERDIDO",
] as const;

export type CrmOpportunityStageValue = (typeof CRM_OPPORTUNITY_STAGES)[number];

export const CRM_OPPORTUNITY_STAGE_LABELS: Record<CrmOpportunityStageValue, string> = {
  PROSPECCAO: "Prospecção",
  QUALIFICACAO: "Qualificação",
  PROPOSTA: "Proposta",
  NEGOCIACAO: "Negociação",
  FECHADO_GANHO: "Fechado (Ganho)",
  FECHADO_PERDIDO: "Fechado (Perdido)",
};

export const CRM_ACTIVITY_TYPES = [
  "LIGACAO",
  "REUNIAO",
  "EMAIL",
  "WHATSAPP",
  "TAREFA",
  "NOTA",
] as const;

export type CrmActivityTypeValue = (typeof CRM_ACTIVITY_TYPES)[number];

export const CRM_ACTIVITY_TYPE_LABELS: Record<CrmActivityTypeValue, string> = {
  LIGACAO: "Ligação",
  REUNIAO: "Reunião",
  EMAIL: "E-mail",
  WHATSAPP: "WhatsApp",
  TAREFA: "Tarefa",
  NOTA: "Nota",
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

export const DOCUMENT_TYPES = [
  "ART",
  "Declaração de não uso de GLP ou GN",
  "Documento complementar 1",
  "Documento complementar 2",
  "Documento complementar 3",
  "Documento complementar 4",
  "Memorial básico de construção",
  "Memorial Descritivo",
  "Memorial industrial de segurança contra incêndio",
  "Planta 01",
  "Planta 02",
  "Planta 03",
  "Planta 04",
  "Planta 05",
  "Planta 06",
  "Planta 07",
  "DAE",
  "Outro",
] as const;

export type DocumentTypeOption = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_STATUSES = [
  "EXIGENCIAS_LEVANTADAS",
  "APROVADO_CBMSE",
  "PENDENTE_ASSINATURA",
  "VALIDADO",
  "PROTOCOLADO",
] as const;

export type DocumentStatusValue = (typeof DOCUMENT_STATUSES)[number];

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatusValue, string> = {
  EXIGENCIAS_LEVANTADAS: "Exigências Levantadas",
  APROVADO_CBMSE: "Aprovado CBMSE",
  PENDENTE_ASSINATURA: "Pendente assinatura",
  VALIDADO: "Validado",
  PROTOCOLADO: "Protocolado",
};

export const LOCKED_CLIENT_DOC_STATUSES = new Set<string>([
  "VALIDADO",
  "PROTOCOLADO",
]);

export function isClientDocumentLocked(statusDocumento?: string | null): boolean {
  return Boolean(statusDocumento && LOCKED_CLIENT_DOC_STATUSES.has(statusDocumento));
}

export function resolveContractBillingAccess(params: {
  role: string;
  groupName?: string | null;
  effectivePermissions?: Partial<ModulePermissionsMap> | null;
  isPortalClientOwner?: boolean;
}): { canView: boolean; canEdit: boolean } {
  if (params.role === "owner" || params.role === "admin") {
    return { canView: true, canEdit: true };
  }
  if (params.isPortalClientOwner) {
    return { canView: true, canEdit: false };
  }
  if (params.role === "CLIENTE") {
    return { canView: false, canEdit: false };
  }
  const normalizedGroup = (params.groupName ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  if (
    normalizedGroup === "PROJETOS" ||
    normalizedGroup === "SETOR_PROJETOS" ||
    normalizedGroup.includes("PROJETO")
  ) {
    return { canView: false, canEdit: false };
  }
  if (normalizedGroup === "ADM_FINANCEIRO") {
    return { canView: true, canEdit: true };
  }
  const finLevel = params.effectivePermissions?.financeiro;
  if (finLevel === "EDIT" || finLevel === "ADMIN") {
    return { canView: true, canEdit: true };
  }
  return { canView: false, canEdit: false };
}

export type FileReviewFlagCode =
  | "FILE_OVER_5MB"
  | "NON_PDF_FILE"
  | "CNPJ_MISMATCH"
  | "CEP_MISMATCH"
  | "ADDRESS_MISMATCH"
  | "PROJECT_DATA_MISSING";

export interface FileReviewFlag {
  code: FileReviewFlagCode;
  severity: "warning" | "info";
  message: string;
  expected?: string | null;
  found?: string | null;
}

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
  "EM_ELABORACAO",
  "AGUARDANDO_ASSINATURA",
  "EM_ANDAMENTO",
  "AGUARDANDO_PAGAMENTO_DAE",
  "EM_ANALISE_CBMSE",
  "PENDENTE_CLIENTE",
  "APROVADO",
  "CONCLUIDO",
] as const;

export type ProjectClientStatus = (typeof PROJECT_CLIENT_STATUSES)[number];

export const PROJECT_CLIENT_STATUS_LABELS: Record<ProjectClientStatus, string> = {
  AGUARDANDO_DOCUMENTOS: "Aguardando Documentos",
  EM_ELABORACAO: "Em Elaboração",
  AGUARDANDO_ASSINATURA: "Aguardando Assinatura",
  EM_ANDAMENTO: "Em Andamento",
  AGUARDANDO_PAGAMENTO_DAE: "Aguardando Pagamento DAE",
  EM_ANALISE_CBMSE: "Em Análise no CBMSE",
  PENDENTE_CLIENTE: "Pendente Cliente",
  APROVADO: "Aprovado",
  CONCLUIDO: "Concluído",
};

export const PROJECT_CLIENT_STATUS_PROGRESS: Record<ProjectClientStatus, number> = {
  AGUARDANDO_DOCUMENTOS: 10,
  EM_ELABORACAO: 25,
  AGUARDANDO_ASSINATURA: 40,
  EM_ANDAMENTO: 50,
  AGUARDANDO_PAGAMENTO_DAE: 60,
  EM_ANALISE_CBMSE: 75,
  PENDENTE_CLIENTE: 55,
  APROVADO: 90,
  CONCLUIDO: 100,
};

export const DAE_STATUSES = ["PENDENTE", "PAGO", "ISENTO"] as const;
export type DaeStatusValue = (typeof DAE_STATUSES)[number];

export const DAE_STATUS_LABELS: Record<DaeStatusValue, string> = {
  PENDENTE: "Pendente",
  PAGO: "Pago",
  ISENTO: "Isento",
};

export const INSTALLMENT_STATUSES = ["PENDENTE", "PAGO", "ATRASADO"] as const;
export type InstallmentStatusValue = (typeof INSTALLMENT_STATUSES)[number];

export const INSTALLMENT_STATUS_LABELS: Record<InstallmentStatusValue, string> = {
  PENDENTE: "Pendente",
  PAGO: "Pago",
  ATRASADO: "Atrasado",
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

// ─── Validação Automática de Assinatura Digital em PDF (Feature 001) ───

export const CERTIFICATE_ORIGINS = [
  "ICP-BRASIL",
  "GOV_BR",
  "DESCONHECIDA",
] as const;

export type CertificateOrigin = (typeof CERTIFICATE_ORIGINS)[number];

export const CERTIFICATE_ORIGIN_LABELS: Record<CertificateOrigin, string> = {
  "ICP-BRASIL": "ICP-Brasil",
  GOV_BR: "gov.br",
  DESCONHECIDA: "Desconhecida",
};

export const REVOCATION_STATUSES = [
  "GOOD",
  "REVOKED",
  "UNAVAILABLE",
  "NOT_CHECKED",
] as const;

export type RevocationStatus = (typeof REVOCATION_STATUSES)[number];

export const REVOCATION_STATUS_LABELS: Record<RevocationStatus, string> = {
  GOOD: "Não revogado",
  REVOKED: "Revogado",
  UNAVAILABLE: "Indisponível",
  NOT_CHECKED: "Não verificado",
};

export const TIMESTAMP_STATUSES = [
  "VALID",
  "INVALID",
  "MISSING",
  "UNAVAILABLE",
] as const;

export type TimestampStatus = (typeof TIMESTAMP_STATUSES)[number];

export const TIMESTAMP_STATUS_LABELS: Record<TimestampStatus, string> = {
  VALID: "Válido",
  INVALID: "Inválido",
  MISSING: "Ausente",
  UNAVAILABLE: "Indisponível",
};

export type ValidationErrorCode =
  | "UNSUPPORTED_FORMAT"
  | "NO_SIGNATURES"
  | "CORRUPTED_PDF"
  | "ENCRYPTED_PDF"
  | "BYTE_RANGE_MISMATCH"
  | "INVALID_CRYPTO_SIGNATURE"
  | "UNTRUSTED_CHAIN"
  | "CERTIFICATE_EXPIRED"
  | "CERTIFICATE_REVOKED"
  | "REVOCATION_UNAVAILABLE"
  | "TIMESTAMP_MISSING"
  | "TIMESTAMP_INVALID"
  | "VALIDATION_TIMEOUT"
  | "MULTIPLE_SIGNERS_FAILED";

export interface PdfSignerReport {
  index: number;
  commonName: string;
  document?: string | null;
  issuer: string;
  serialNumber: string;
  origin: CertificateOrigin;
  signedAt?: string | null;
  validFrom: string;
  validTo: string;
  byteRangeIntact: boolean;
  cryptoValid: boolean;
  chainValid: boolean;
  withinValidityWindow: boolean;
  revocationStatus: RevocationStatus;
  revocationMethod?: "OCSP" | "CRL" | null;
  revocationCheckedAt?: string | null;
  revocationDetails?: string | null;
  timestampStatus: TimestampStatus;
  timestampTime?: string | null;
  timestampAuthority?: string | null;
  signatureValid: boolean;
  errors: { code: ValidationErrorCode; message: string }[];
}

export interface PdfValidationReport {
  schemaVersion: 1;
  mode: "STRICT_ONLINE";
  checkedAt: string;
  durationMs: number;
  overallStatus: "VALID" | "INVALID" | "PENDING";
  totalSignatures: number;
  validSignatures: number;
  errorCode?: ValidationErrorCode | null;
  summary: string;
  signers: PdfSignerReport[];
}

export function isStructuredPdfReport(value: unknown): value is PdfValidationReport {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return candidate.schemaVersion === 1 && Array.isArray(candidate.signers);
}
