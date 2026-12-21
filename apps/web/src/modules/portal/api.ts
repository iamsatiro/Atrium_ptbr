import { apiFetch, apiUpload } from "@/core/utils/api";
import type {
  PortalContractBilling,
  PortalProjectDetail,
  PortalProjectFile,
  PortalProjectSummary,
  PortalSessionInfo,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

export function verifyPortalMagicLink(token: string): Promise<{
  authenticated: boolean;
  projectId: string | null;
  user: PortalSessionInfo["user"];
  client: PortalSessionInfo["client"];
  organization: PortalSessionInfo["organization"];
}> {
  return apiFetch("/portal/auth/verify", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export function requestNewPortalLink(email: string): Promise<{ requested: boolean }> {
  return apiFetch("/portal/auth/request-link", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function logoutPortal(): Promise<{ ok: boolean }> {
  return apiFetch("/portal/auth/logout", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export function getPortalMe(): Promise<PortalSessionInfo> {
  return apiFetch<PortalSessionInfo>("/portal/me");
}

export function listPortalProjects(): Promise<PortalProjectSummary[]> {
  return apiFetch<PortalProjectSummary[]>("/portal/projects");
}

export function getPortalProject(projectId: string): Promise<PortalProjectDetail> {
  return apiFetch<PortalProjectDetail>(`/portal/projects/${projectId}`);
}

export function uploadPortalProjectFile(
  projectId: string,
  file: File,
  options?: {
    requiredDocumentId?: string;
    parentFileId?: string;
    tipoDocumento?: string;
  },
): Promise<PortalProjectFile> {
  const formData = new FormData();
  formData.append("file", file);
  if (options?.requiredDocumentId) {
    formData.append("requiredDocumentId", options.requiredDocumentId);
  }
  if (options?.parentFileId) {
    formData.append("parentFileId", options.parentFileId);
  }
  if (options?.tipoDocumento) {
    formData.append("tipoDocumento", options.tipoDocumento);
  }
  return apiUpload<PortalProjectFile>(`/portal/projects/${projectId}/files`, formData);
}

export function replacePortalProjectFile(
  projectId: string,
  fileId: string,
  file: File,
): Promise<PortalProjectFile> {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<PortalProjectFile>(
    `/portal/projects/${projectId}/files/${fileId}/replace`,
    formData,
  );
}

export function deletePortalProjectFile(
  projectId: string,
  fileId: string,
): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(
    `/portal/projects/${projectId}/files/${fileId}`,
    { method: "DELETE" },
  );
}

export function portalFileDownloadUrl(projectId: string, fileId: string): string {
  return `${API_URL}/api/portal/projects/${projectId}/files/${fileId}/download`;
}

export function getPortalContractBilling(projectId: string): Promise<PortalContractBilling> {
  return apiFetch<PortalContractBilling>(`/portal/projects/${projectId}/contract-billing`);
}

export function portalContractPdfUrl(projectId: string): string {
  return `${API_URL}/api/portal/projects/${projectId}/contract-billing/contract-pdf`;
}
