export interface Contract {
  id: string;
  organizationId: string;
  clientId: string;
  valor: number;
  dataContrato: string;
  status: string;
  createdAt: string;
  client?: {
    id: string;
    nome: string;
  };
  _count?: {
    projects: number;
  };
}

export interface CreateContractInput {
  clientId: string;
  valor: number;
  dataContrato: string;
  status?: string;
}
