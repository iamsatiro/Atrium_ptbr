import { apiFetch, apiUpload } from "@/core/utils/api";
import type {
  Client,
  ClientImportResult,
  CreateClientInput,
  CrmActivity,
  CrmLead,
  CrmOpportunity,
  UpdateClientInput,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

export function listClients(search?: string): Promise<Client[]> {
  const qs = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  return apiFetch<Client[]>(`/crm/clients${qs}`);
}

export function getClient(id: string): Promise<Client> {
  return apiFetch<Client>(`/crm/clients/${id}`);
}

export function createClient(input: CreateClientInput): Promise<Client> {
  return apiFetch<Client>("/crm/clients", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateClient(id: string, input: UpdateClientInput): Promise<Client> {
  return apiFetch<Client>(`/crm/clients/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteClient(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(`/crm/clients/${id}`, {
    method: "DELETE",
  });
}

export function clientImportTemplateUrl(): string {
  return `${API_URL}/api/crm/clients/import-template`;
}

export function importClientsXlsx(file: File): Promise<ClientImportResult> {
  const formData = new FormData();
  formData.append("file", file);
  return apiUpload<ClientImportResult>("/crm/clients/import", formData);
}

// ─── NextCRM: Leads ───

export function listCrmLeads(status?: string): Promise<CrmLead[]> {
  return apiFetch<CrmLead[]>(`/crm/leads${status ? `?status=${encodeURIComponent(status)}` : ""}`);
}

export function createCrmLead(data: Partial<CrmLead> & { nome: string }): Promise<CrmLead> {
  return apiFetch<CrmLead>("/crm/leads", { method: "POST", body: JSON.stringify(data) });
}

export function updateCrmLead(id: string, data: Partial<CrmLead>): Promise<CrmLead> {
  return apiFetch<CrmLead>(`/crm/leads/${id}`, { method: "PATCH", body: JSON.stringify(data) });
}

export function deleteCrmLead(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(`/crm/leads/${id}`, { method: "DELETE" });
}

export function convertCrmLead(
  id: string,
  data: { createOpportunity?: boolean; opportunityTitulo?: string; opportunityValor?: number },
): Promise<{ lead: CrmLead; client: Client; opportunity: CrmOpportunity | null }> {
  return apiFetch(`/crm/leads/${id}/convert`, { method: "POST", body: JSON.stringify(data) });
}

// ─── NextCRM: Opportunities ───

export function listCrmOpportunities(estagio?: string): Promise<CrmOpportunity[]> {
  return apiFetch<CrmOpportunity[]>(
    `/crm/opportunities${estagio ? `?estagio=${encodeURIComponent(estagio)}` : ""}`,
  );
}

export function createCrmOpportunity(
  data: Partial<CrmOpportunity> & { titulo: string },
): Promise<CrmOpportunity> {
  return apiFetch<CrmOpportunity>("/crm/opportunities", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateCrmOpportunity(
  id: string,
  data: Partial<CrmOpportunity>,
): Promise<CrmOpportunity> {
  return apiFetch<CrmOpportunity>(`/crm/opportunities/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteCrmOpportunity(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(`/crm/opportunities/${id}`, {
    method: "DELETE",
  });
}

// ─── NextCRM: Activities ───

export function listCrmActivities(concluida?: boolean): Promise<CrmActivity[]> {
  const qs = concluida !== undefined ? `?concluida=${String(concluida)}` : "";
  return apiFetch<CrmActivity[]>(`/crm/activities${qs}`);
}

export function createCrmActivity(
  data: Partial<CrmActivity> & { titulo: string },
): Promise<CrmActivity> {
  return apiFetch<CrmActivity>("/crm/activities", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateCrmActivity(
  id: string,
  data: Partial<CrmActivity>,
): Promise<CrmActivity> {
  return apiFetch<CrmActivity>(`/crm/activities/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteCrmActivity(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(`/crm/activities/${id}`, {
    method: "DELETE",
  });
}
