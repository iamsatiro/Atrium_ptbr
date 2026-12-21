import type {
  DaeStatusValue,
  DocumentStatusValue,
  FileCategoryValue,
  FileUploaderValue,
  InstallmentStatusValue,
  TemplateTypeValue,
} from "@atrium/shared";

export interface PortalSessionInfo {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  client: {
    id: string;
    nome: string;
  };
  organization: {
    id: string;
    name: string;
  };
}

export interface PortalProjectSummary {
  id: string;
  titulo: string;
  clientStatus: string;
  progress: number;
  numeroProcessoAtual: string | null;
  templateType: TemplateTypeValue;
  daeStatus: DaeStatusValue;
  valorDae: number | null;
  daeVencimento: string | null;
  updatedAt: string;
}

export interface PortalProjectFile {
  id: string;
  projectId: string;
  categoria: FileCategoryValue;
  nomeOriginal: string;
  enviadoPor: FileUploaderValue;
  exigeAssinatura: boolean;
  assinaturaValida: boolean | null;
  revisao: string | null;
  tipoDocumento: string | null;
  statusDocumento: DocumentStatusValue | null;
  requiredDocumentId: string | null;
  parentFileId: string | null;
  createdAt: string;
}

export interface PortalRequiredDocument {
  id: string;
  titulo: string;
  tipoDocumento: string | null;
  obrigatorio: boolean;
  ordem: number;
  uploadedFile: PortalProjectFile | null;
}

export interface PortalSignatureDocument extends PortalProjectFile {
  signedFile: PortalProjectFile | null;
}

export interface PortalProjectDetail {
  id: string;
  titulo: string;
  clientStatus: string;
  progress: number;
  numeroProcessoAtual: string | null;
  templateType: TemplateTypeValue;
  projectTypeName?: string | null;
  classificacao: string | null;
  subclassificacao: string | null;
  lotacao: number | null;
  pavimentos: number | null;
  altura: number | null;
  area: number | null;
  areaConstruida: number | null;
  areaAnalise: number | null;
  cargaIncendio: number | null;
  valorDae: number | null;
  daeVencimento: string | null;
  daeStatus: DaeStatusValue;
  daeFileId: string | null;
  daeFileName?: string | null;
  responsibleUser: { id: string; name: string } | null;
  address: {
    cep: string | null;
    logradouro: string | null;
    numero: string | null;
    complemento: string | null;
    bairro: string | null;
  };
  requiredDocuments: PortalRequiredDocument[];
  signatureDocuments: PortalSignatureDocument[];
  docSummary: {
    total: number;
    completed: number;
    pending: number;
  };
}

export interface PortalContractBilling {
  contratoArquivoNome: string | null;
  hasContractPdf: boolean;
  pagamentoValorTotal: number | null;
  pagamentoCondicoes: string | null;
  installments: Array<{
    id: string;
    descricao: string;
    vencimento: string;
    valor: number;
    status: InstallmentStatusValue;
    ordem: number;
  }>;
}
