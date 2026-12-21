import type {
  DocumentStatusValue,
  FileCategoryValue,
  FileUploaderValue,
  TemplateTypeValue,
} from "@atrium/shared";
import { apiFetch, apiUpload } from "@/core/utils/api";
import type {
  ChecklistGroup,
  ChecklistItem,
  ClientPortalLinkInfo,
  CreateProjectInput,
  Project,
  ProjectComment,
  ProjectContractBillingData,
  ProjectFile,
  ProjectImportResult,
  ProjectOverviewData,
  ProjectRequiredDocument,
  ProjectSummary,
  ProjectTeamMember,
  SendClientAccessResult,
  SendForSignatureResult,
  UpdateProjectInput,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

export interface ListProjectsParams {
  search?: string;
  templateType?: TemplateTypeValue | "";
  internalStatus?: string;
  clientId?: string;
  projectTypeId?: string;
  responsibleUserId?: string;
  tagId?: string;
}

export function listProjects(params: ListProjectsParams = {}): Promise<ProjectSummary[]> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.templateType) qs.set("templateType", params.templateType);
  if (params.internalStatus) qs.set("internalStatus", params.internalStatus);
  if (params.clientId) qs.set("clientId", params.clientId);
  if (params.projectTypeId) qs.set("projectTypeId", params.projectTypeId);
  if (params.responsibleUserId) qs.set("responsibleUserId", params.responsibleUserId);
  if (params.tagId) qs.set("tagId", params.tagId);
  const query = qs.toString();
  return apiFetch<ProjectSummary[]>(`/projetos${query ? `?${query}` : ""}`);
}

export function listProjectTeamMembers(): Promise<ProjectTeamMember[]> {
  return apiFetch<ProjectTeamMember[]>("/projetos/members");
}

export function getProjectsOverview(): Promise<ProjectOverviewData> {
  return apiFetch<ProjectOverviewData>("/projetos/overview");
}

export function listProjectComments(projectId: string): Promise<ProjectComment[]> {
  return apiFetch<ProjectComment[]>(`/projetos/${projectId}/comments`);
}

export function createProjectComment(
  projectId: string,
  data: { content: string; mentionedUserIds?: string[] },
): Promise<ProjectComment> {
  return apiFetch<ProjectComment>(`/projetos/${projectId}/comments`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateProjectComment(
  projectId: string,
  commentId: string,
  data: { content: string; mentionedUserIds?: string[] },
): Promise<ProjectComment> {
  return apiFetch<ProjectComment>(`/projetos/${projectId}/comments/${commentId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteProjectComment(
  projectId: string,
  commentId: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(
    `/projetos/${projectId}/comments/${commentId}`,
    { method: "DELETE" },
  );
}

export function projectImportTemplateUrl(): string {
  return `${API_URL}/api/projetos/import-template`;
}

export function importProjectsXlsx(file: File): Promise<ProjectImportResult> {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<ProjectImportResult>("/projetos/import", formData);
}

export function getProject(id: string): Promise<Project> {
  return apiFetch<Project>(`/projetos/${id}`);
}

export function createProject(input: CreateProjectInput): Promise<Project> {
  return apiFetch<Project>("/projetos", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateProject(id: string, input: UpdateProjectInput): Promise<Project> {
  return apiFetch<Project>(`/projetos/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteProject(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(`/projetos/${id}`, {
    method: "DELETE",
  });
}

// ─── Checklists ───

export function createChecklistGroup(
  projectId: string,
  titulo: string,
): Promise<ChecklistGroup> {
  return apiFetch<ChecklistGroup>(`/projetos/${projectId}/checklists/groups`, {
    method: "POST",
    body: JSON.stringify({ titulo }),
  });
}

export function updateChecklistGroup(
  projectId: string,
  groupId: string,
  data: { titulo?: string; ordem?: number },
): Promise<ChecklistGroup> {
  return apiFetch<ChecklistGroup>(`/projetos/${projectId}/checklists/groups/${groupId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteChecklistGroup(
  projectId: string,
  groupId: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(
    `/projetos/${projectId}/checklists/groups/${groupId}`,
    { method: "DELETE" },
  );
}

export function createChecklistItem(
  projectId: string,
  groupId: string,
  titulo: string,
): Promise<ChecklistItem> {
  return apiFetch<ChecklistItem>(
    `/projetos/${projectId}/checklists/groups/${groupId}/items`,
    {
      method: "POST",
      body: JSON.stringify({ titulo }),
    },
  );
}

export function updateChecklistItem(
  projectId: string,
  itemId: string,
  data: { titulo?: string; concluido?: boolean; ordem?: number },
): Promise<ChecklistItem> {
  return apiFetch<ChecklistItem>(`/projetos/${projectId}/checklists/items/${itemId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteChecklistItem(
  projectId: string,
  itemId: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(
    `/projetos/${projectId}/checklists/items/${itemId}`,
    { method: "DELETE" },
  );
}

// ─── Arquivos ───

export function uploadProjectFile(
  projectId: string,
  file: File,
  meta: {
    categoria: FileCategoryValue;
    enviadoPor: FileUploaderValue;
    exigeAssinatura: boolean;
    revisao?: string;
    tipoDocumento?: string;
    statusDocumento?: DocumentStatusValue;
  },
): Promise<ProjectFile> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("categoria", meta.categoria);
  formData.append("enviadoPor", meta.enviadoPor);
  formData.append("exigeAssinatura", String(meta.exigeAssinatura));
  if (meta.revisao?.trim()) formData.append("revisao", meta.revisao.trim());
  if (meta.tipoDocumento?.trim()) formData.append("tipoDocumento", meta.tipoDocumento.trim());
  if (meta.statusDocumento) formData.append("statusDocumento", meta.statusDocumento);
  return apiUpload<ProjectFile>(`/projetos/${projectId}/files`, formData);
}

export function updateProjectFileValidation(
  projectId: string,
  fileId: string,
  data: {
    exigeAssinatura?: boolean;
    revisao?: string | null;
    tipoDocumento?: string | null;
    statusDocumento?: DocumentStatusValue | null;
  },
): Promise<ProjectFile> {
  return apiFetch<ProjectFile>(`/projetos/${projectId}/files/${fileId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function revalidateProjectFile(
  projectId: string,
  fileId: string,
): Promise<ProjectFile> {
  return apiFetch<ProjectFile>(`/projetos/${projectId}/files/${fileId}/revalidate`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export function deleteProjectFile(
  projectId: string,
  fileId: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(
    `/projetos/${projectId}/files/${fileId}`,
    { method: "DELETE" },
  );
}

export function projectFileDownloadUrl(projectId: string, fileId: string): string {
  return `${API_URL}/api/projetos/${projectId}/files/${fileId}/download`;
}

export function projectFilePreviewUrl(projectId: string, fileId: string): string {
  return `${API_URL}/api/projetos/${projectId}/files/${fileId}/preview`;
}

export function sendProjectFilesForSignature(
  projectId: string,
  data: { to?: string; subject?: string; message?: string },
): Promise<SendForSignatureResult> {
  return apiFetch<SendForSignatureResult>(
    `/projetos/${projectId}/files/send-for-signature`,
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
}

// ─── Documentação Mínima ────────────────────────────────────────────────────

export function listRequiredDocuments(projectId: string): Promise<ProjectRequiredDocument[]> {
  return apiFetch<ProjectRequiredDocument[]>(`/projetos/${projectId}/required-documents`);
}

export function createRequiredDocument(
  projectId: string,
  data: { titulo: string; tipoDocumento?: string | null; obrigatorio?: boolean },
): Promise<ProjectRequiredDocument> {
  return apiFetch<ProjectRequiredDocument>(`/projetos/${projectId}/required-documents`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function deleteRequiredDocument(
  projectId: string,
  docId: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(
    `/projetos/${projectId}/required-documents/${docId}`,
    { method: "DELETE" },
  );
}

// ─── Contrato e Pagamento ───────────────────────────────────────────────────

export function getProjectContractBilling(projectId: string): Promise<ProjectContractBillingData> {
  return apiFetch<ProjectContractBillingData>(`/projetos/${projectId}/contract-billing`);
}

export function updateProjectContractBilling(
  projectId: string,
  data: {
    pagamentoValorTotal?: number | null;
    pagamentoCondicoes?: string | null;
    installments?: Array<{
      descricao: string;
      vencimento: string;
      valor: number;
      status?: string;
    }>;
  },
): Promise<ProjectContractBillingData> {
  return apiFetch<ProjectContractBillingData>(`/projetos/${projectId}/contract-billing`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function uploadProjectContractPdf(
  projectId: string,
  file: File,
): Promise<ProjectContractBillingData> {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<ProjectContractBillingData>(
    `/projetos/${projectId}/contract-billing/contract-pdf`,
    formData,
  );
}

export function projectContractPdfUrl(projectId: string): string {
  return `${API_URL}/api/projetos/${projectId}/contract-billing/contract-pdf`;
}

// ─── Acesso do Cliente (Link Mágico) ────────────────────────────────────────

export function listClientPortalLinks(projectId: string): Promise<ClientPortalLinkInfo[]> {
  return apiFetch<ClientPortalLinkInfo[]>(`/projetos/${projectId}/portal-access`);
}

export function sendClientPortalAccess(
  projectId: string,
  data: {
    channel: "EMAIL" | "WHATSAPP";
    email?: string;
    phone?: string;
    expiresInDays?: number;
  },
): Promise<SendClientAccessResult> {
  return apiFetch<SendClientAccessResult>(`/projetos/${projectId}/portal-access/send`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function revokeClientPortalLink(
  projectId: string,
  linkId: string,
): Promise<{ revoked: boolean; id: string }> {
  return apiFetch<{ revoked: boolean; id: string }>(
    `/projetos/${projectId}/portal-access/${linkId}/revoke`,
    { method: "POST", body: JSON.stringify({}) },
  );
}
