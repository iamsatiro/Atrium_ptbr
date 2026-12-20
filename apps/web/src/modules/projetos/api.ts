import type { FileCategoryValue, FileUploaderValue, TemplateTypeValue } from "@atrium/shared";
import { apiFetch, apiUpload } from "@/core/utils/api";
import type {
  ChecklistGroup,
  ChecklistItem,
  CreateProjectInput,
  Project,
  ProjectFile,
  ProjectSummary,
  UpdateProjectInput,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

export interface ListProjectsParams {
  search?: string;
  templateType?: TemplateTypeValue | "";
  internalStatus?: string;
  clientId?: string;
}

export function listProjects(params: ListProjectsParams = {}): Promise<ProjectSummary[]> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.templateType) qs.set("templateType", params.templateType);
  if (params.internalStatus) qs.set("internalStatus", params.internalStatus);
  if (params.clientId) qs.set("clientId", params.clientId);
  const query = qs.toString();
  return apiFetch<ProjectSummary[]>(`/projetos${query ? `?${query}` : ""}`);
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
  },
): Promise<ProjectFile> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("categoria", meta.categoria);
  formData.append("enviadoPor", meta.enviadoPor);
  formData.append("exigeAssinatura", String(meta.exigeAssinatura));
  return apiUpload<ProjectFile>(`/projetos/${projectId}/files`, formData);
}

export function updateProjectFileValidation(
  projectId: string,
  fileId: string,
  data: {
    exigeAssinatura?: boolean;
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
