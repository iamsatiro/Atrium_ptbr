import type {
  DatasCBMSE,
  FileCategoryValue,
  FileUploaderValue,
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
  createdAt: string;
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
}

export interface ProjectContractRef {
  id: string;
  valor: number;
  status: string;
  dataContrato: string;
}

export interface ProjectSummary {
  id: string;
  organizationId: string;
  titulo: string;
  clientId: string;
  contractId: string | null;
  templateType: TemplateTypeValue;
  internalStatus: string;
  clientStatus: string;
  processoAnterior: string | null;
  classificacao: string | null;
  lotacao: number | null;
  pavimentos: number | null;
  altura: number | null;
  area: number | null;
  cargaIncendio: number | null;
  servicosSelecionados: string[];
  datasCBMSE: DatasCBMSE;
  createdAt: string;
  updatedAt: string;
  client: ProjectClientRef;
  contract: ProjectContractRef | null;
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
  contractId?: string | null;
  templateType?: TemplateTypeValue;
  internalStatus?: string;
  clientStatus?: string;
  processoAnterior?: string | null;
  classificacao?: string | null;
  lotacao?: number | null;
  pavimentos?: number | null;
  altura?: number | null;
  area?: number | null;
  cargaIncendio?: number | null;
  servicosSelecionados?: string[];
  datasCBMSE?: DatasCBMSE;
}

export type UpdateProjectInput = Partial<CreateProjectInput>;
