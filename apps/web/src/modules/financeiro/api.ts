import { apiFetch } from "@/core/utils/api";
import type { Contract, CreateContractInput } from "./types";

export function listContracts(clientId?: string): Promise<Contract[]> {
  const qs = clientId ? `?clientId=${encodeURIComponent(clientId)}` : "";
  return apiFetch<Contract[]>(`/financeiro/contracts${qs}`);
}

export function createContract(input: CreateContractInput): Promise<Contract> {
  return apiFetch<Contract>("/financeiro/contracts", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
