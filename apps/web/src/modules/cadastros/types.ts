export interface ProjectTag {
  id: string;
  organizationId: string;
  name: string;
  color: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { projects: number };
}

export interface ProjectType {
  id: string;
  organizationId: string;
  name: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { projects: number };
}

export interface ProjectServiceItem {
  id: string;
  organizationId: string;
  name: string;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  _count?: { projects: number };
}

export interface RemoveCadastroResult {
  id: string;
  action: "deleted" | "deactivated";
  deleted?: boolean;
  active?: boolean;
}
