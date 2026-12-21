import { apiFetch } from "@/core";
import type {
  ProjectServiceItem,
  ProjectTag,
  ProjectType,
  RemoveCadastroResult,
} from "./types";

function activeQuery(activeOnly?: boolean): string {
  return activeOnly ? "?active=true" : "";
}

// ─── TAGs ─────────────────────────────────────────────────────────────────────

export async function listProjectTags(activeOnly?: boolean): Promise<ProjectTag[]> {
  return apiFetch<ProjectTag[]>(`/cadastros/tags${activeQuery(activeOnly)}`);
}

export async function createProjectTag(data: {
  name: string;
  color: string;
  active?: boolean;
}): Promise<ProjectTag> {
  return apiFetch<ProjectTag>("/cadastros/tags", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProjectTag(
  id: string,
  data: { name?: string; color?: string; active?: boolean },
): Promise<ProjectTag> {
  return apiFetch<ProjectTag>(`/cadastros/tags/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function removeProjectTag(id: string): Promise<RemoveCadastroResult> {
  return apiFetch<RemoveCadastroResult>(`/cadastros/tags/${id}`, {
    method: "DELETE",
  });
}

// ─── Tipos de Projeto ─────────────────────────────────────────────────────────

export async function listProjectTypes(activeOnly?: boolean): Promise<ProjectType[]> {
  return apiFetch<ProjectType[]>(`/cadastros/project-types${activeQuery(activeOnly)}`);
}

export async function createProjectType(data: {
  name: string;
  active?: boolean;
}): Promise<ProjectType> {
  return apiFetch<ProjectType>("/cadastros/project-types", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProjectType(
  id: string,
  data: { name?: string; active?: boolean },
): Promise<ProjectType> {
  return apiFetch<ProjectType>(`/cadastros/project-types/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function removeProjectType(id: string): Promise<RemoveCadastroResult> {
  return apiFetch<RemoveCadastroResult>(`/cadastros/project-types/${id}`, {
    method: "DELETE",
  });
}

// ─── Serviços de Projeto ──────────────────────────────────────────────────────

export async function listProjectServices(
  activeOnly?: boolean,
): Promise<ProjectServiceItem[]> {
  return apiFetch<ProjectServiceItem[]>(
    `/cadastros/project-services${activeQuery(activeOnly)}`,
  );
}

export async function createProjectService(data: {
  name: string;
  active?: boolean;
  sortOrder?: number;
}): Promise<ProjectServiceItem> {
  return apiFetch<ProjectServiceItem>("/cadastros/project-services", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProjectService(
  id: string,
  data: { name?: string; active?: boolean; sortOrder?: number },
): Promise<ProjectServiceItem> {
  return apiFetch<ProjectServiceItem>(`/cadastros/project-services/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function removeProjectService(
  id: string,
): Promise<RemoveCadastroResult> {
  return apiFetch<RemoveCadastroResult>(`/cadastros/project-services/${id}`, {
    method: "DELETE",
  });
}
