import type {
  DatasCBMSE,
  DaeStatusValue,
  DocumentStatusValue,
  FileCategoryValue,
  FileReviewFlag,
  FileUploaderValue,
  InstallmentStatusValue,
  PdfValidationReport,
  TemplateTypeValue,
} from "@atrium/shared";

export interface ChecklistItem {
  id: string;
  groupId: string;
  titulo: string;
  concluido: boolean;
  ordem: number;
}

export interface ChecklistGroup {
  id: string;
  projectId: string;
  titulo: string;
  ordem: number;
  items: ChecklistItem[];
}

export interface ProjectFile {
  id: string;
  projectId: string;
  categoria: FileCategoryValue;
  nomeOriginal: string;
  caminhoArquivo: string;
  enviadoPor: FileUploaderValue;
  exigeAssinatura: boolean;
  assinaturaValida: boolean | null;
  relatorioValidacao: PdfValidationReport | Record<string, unknown> | null;
  revisao: string | null;
  tipoDocumento: string | null;
  statusDocumento: DocumentStatusValue | null;
  reviewFlags: FileReviewFlag[] | null;
  requiredDocumentId?: string | null;
  parentFileId?: string | null;
  createdAt: string;
}

export interface ProjectRequiredDocument {
  id: string;
  organizationId: string;
  projectId: string;
  titulo: string;
  tipoDocumento: string | null;
  obrigatorio: boolean;
  ordem: number;
  createdAt: string;
}

export interface ProjectInstallment {
  id: string;
  descricao: string;
  vencimento: string;
  valor: number;
  status: InstallmentStatusValue;
  ordem: number;
}

export interface ProjectContractBillingData {
  contratoArquivoNome: string | null;
  hasContractPdf: boolean;
  pagamentoValorTotal: number | null;
  pagamentoCondicoes: string | null;
  installments: ProjectInstallment[];
}

export interface ClientPortalLinkInfo {
  id: string;
  email: string;
  expiresAt: string;
  revokedAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface SendClientAccessResult {
  linkId: string;
  email: string;
  expiresAt: string;
  magicLinkUrl: string;
  whatsappUrl: string | null;
  whatsappMessage: string;
  emailSent: boolean;
}

export interface ProjectClientRef {
  id: string;
  tipo: string;
  nome: string;
  cnpj: string | null;
  cep?: string | null;
  logradouro?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  responsavelNome?: string | null;
  responsavelEmail?: string | null;
  responsavelTelefone?: string | null;
  responsavelCargo?: string | null;
  contacts?: Array<{
    id: string;
    role: string;
    name: string;
    email: string | null;
    phone: string | null;
  }>;
}

export interface SendForSignatureResult {
  sent: boolean;
  to: string;
  fileCount: number;
  fileNames: string[];
}

export interface ProjectContractRef {
  id: string;
  valor: number;
  status: string;
  dataContrato: string;
}

export interface ProjectTeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface ProjectTagRef {
  id: string;
  name: string;
  color: string;
  active: boolean;
}

export interface ProjectTypeRef {
  id: string;
  name: string;
  active: boolean;
}

export interface ProjectServiceRef {
  id: string;
  name: string;
  active: boolean;
  sortOrder: number;
}

export interface ProjectImportResult {
  created: number;
  skipped: number;
  errors: Array<{ row: number; message: string }>;
}

export interface ProjectOverviewItem {
  id: string;
  titulo: string;
  clientNome: string;
  responsibleName: string | null;
  updatedAt: string;
}

export interface ProjectOverviewData {
  conversao: number | null;
  tmtDias: number | null;
  mediaRevisoes: number | null;
  tmaDias: number | null;
  projetosComExigencias: ProjectOverviewItem[];
  projetosTravadosCliente: ProjectOverviewItem[];
}

export interface ProjectComment {
  id: string;
  organizationId: string;
  projectId: string;
  authorId: string;
  content: string;
  mentionedUserIds: string[];
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string;
    email: string;
  };
}

export interface ProjectSummary {
  id: string;
  organizationId: string;
  titulo: string;
  clientId: string;
  contractId: string | null;
  projectTypeId: string | null;
  responsibleUserId: string | null;
  templateType: TemplateTypeValue;
  internalStatus: string;
  clientStatus: string;
  numeroProcessoAtual: string | null;
  processoAnterior: string | null;
  classificacao: string | null;
  subclassificacao?: string | null;
  lotacao: number | null;
  pavimentos: number | null;
  altura: number | null;
  area: number | null;
  areaConstruida?: number | null;
  areaAnalise?: number | null;
  cargaIncendio: number | null;
  valorDae: number | null;
  daeVencimento?: string | null;
  daeStatus?: DaeStatusValue;
  riscosEspeciais: string | null;
  observacoes: string | null;
  sameAddressAsClient: boolean;
  edificacaoCep: string | null;
  edificacaoLogradouro: string | null;
  edificacaoNumero: string | null;
  edificacaoComplemento: string | null;
  edificacaoBairro: string | null;
  servicosSelecionados: string[];
  datasCBMSE: DatasCBMSE;
  createdAt: string;
  updatedAt: string;
  client: ProjectClientRef;
  contract: ProjectContractRef | null;
  projectType?: ProjectTypeRef | null;
  responsibleUser?: { id: string; name: string; email: string } | null;
  tags?: ProjectTagRef[];
  services?: ProjectServiceRef[];
  checklistTotal: number;
  checklistDone: number;
  _count: {
    files: number;
    checklistGroups: number;
  };
}

export interface Project extends Omit<ProjectSummary, "checklistTotal" | "checklistDone" | "_count"> {
  checklistGroups: ChecklistGroup[];
  files: ProjectFile[];
}

export interface CreateProjectInput {
  titulo: string;
  clientId: string;
  projectTypeId?: string | null;
  responsibleUserId?: string | null;
  templateType?: TemplateTypeValue;
  internalStatus?: string;
  clientStatus?: string;
  numeroProcessoAtual?: string | null;
  processoAnterior?: string | null;
  classificacao?: string | null;
  subclassificacao?: string | null;
  lotacao?: number | null;
  pavimentos?: number | null;
  altura?: number | null;
  area?: number | null;
  areaConstruida?: number | null;
  areaAnalise?: number | null;
  cargaIncendio?: number | null;
  valorDae?: number | null;
  daeVencimento?: string | null;
  daeStatus?: DaeStatusValue;
  riscosEspeciais?: string | null;
  observacoes?: string | null;
  sameAddressAsClient?: boolean;
  edificacaoCep?: string | null;
  edificacaoLogradouro?: string | null;
  edificacaoNumero?: string | null;
  edificacaoComplemento?: string | null;
  edificacaoBairro?: string | null;
  tagIds?: string[];
  serviceIds?: string[];
  servicosSelecionados?: string[];
  datasCBMSE?: DatasCBMSE;
}

export type UpdateProjectInput = Partial<CreateProjectInput>;
