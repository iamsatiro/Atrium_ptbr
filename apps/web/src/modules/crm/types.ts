import type { ClientContactRoleValue } from "@atrium/shared";

export interface ClientContact {
  id: string;
  clientId: string;
  role: ClientContactRoleValue;
  name: string;
  email: string | null;
  phone: string | null;
  createdAt: string;
}

export interface ClientContactInput {
  role: ClientContactRoleValue;
  name: string;
  email?: string;
  phone?: string;
}

export interface Client {
  id: string;
  organizationId: string;
  tipo: string;
  nome: string;
  cnpj: string | null;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  responsavelNome: string | null;
  responsavelEmail: string | null;
  responsavelTelefone: string | null;
  responsavelCargo: string | null;
  contacts?: ClientContact[];
  createdAt: string;
  _count?: {
    projects: number;
    contracts: number;
  };
}

export interface CreateClientInput {
  tipo?: string;
  nome: string;
  cnpj?: string;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  responsavelNome?: string;
  responsavelEmail?: string;
  responsavelTelefone?: string;
  responsavelCargo?: string;
  contacts?: ClientContactInput[];
}

export type UpdateClientInput = Partial<CreateClientInput>;

export interface ClientImportResult {
  created: number;
  skipped: number;
  errors: Array<{ row: number; message: string }>;
}

export interface CrmLead {
  id: string;
  organizationId: string;
  clientId: string | null;
  nome: string;
  empresa: string | null;
  email: string | null;
  telefone: string | null;
  origem: string | null;
  status: string;
  observacoes: string | null;
  createdAt: string;
  client?: { id: string; nome: string } | null;
}

export interface CrmOpportunity {
  id: string;
  organizationId: string;
  clientId: string | null;
  leadId: string | null;
  titulo: string;
  valor: number | null;
  estagio: string;
  probabilidade: number;
  previsaoFechamento: string | null;
  observacoes: string | null;
  createdAt: string;
  client?: { id: string; nome: string } | null;
}

export interface CrmActivity {
  id: string;
  organizationId: string;
  clientId: string | null;
  leadId: string | null;
  opportunityId: string | null;
  tipo: string;
  titulo: string;
  descricao: string | null;
  dataAgendada: string | null;
  concluida: boolean;
  createdAt: string;
  client?: { id: string; nome: string } | null;
  lead?: { id: string; nome: string } | null;
  opportunity?: { id: string; titulo: string } | null;
}
