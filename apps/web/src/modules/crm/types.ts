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
}

export type UpdateClientInput = Partial<CreateClientInput>;
