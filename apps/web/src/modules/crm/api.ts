import { apiFetch } from "@/core/utils/api";
import type { Client, CreateClientInput, UpdateClientInput } from "./types";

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
