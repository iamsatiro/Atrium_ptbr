import type { AccessLevel, ModulePermissionsMap } from "@atrium/shared";

export interface AccessGroup {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  permissions: Partial<Record<string, AccessLevel>>;
  createdAt: string;
  _count?: { members: number };
}

export interface OrgMemberAccess {
  id: string;
  userId: string;
  role: "owner" | "admin" | "member" | string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  accessMode: "GROUP" | "INDIVIDUAL" | string;
  groupId: string | null;
  groupName: string | null;
  customPermissions: Partial<Record<string, AccessLevel>> | null;
  effectivePermissions: ModulePermissionsMap;
}
