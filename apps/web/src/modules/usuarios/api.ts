import type { AccessLevel, ModulePermissionsMap } from "@atrium/shared";
import { apiFetch } from "@/core";
import type { AccessGroup, OrgMemberAccess } from "./types";

export function getMyPermissions(): Promise<{
  role: string;
  accessMode: string;
  groupId: string | null;
  groupName: string | null;
  permissions: ModulePermissionsMap;
}> {
  return apiFetch("/usuarios/me-permissions");
}

export function listOrgMembers(): Promise<OrgMemberAccess[]> {
  return apiFetch<OrgMemberAccess[]>("/usuarios/members");
}

export function createOrgMember(data: {
  name: string;
  email: string;
  password?: string;
  role?: "admin" | "member";
  accessMode?: "GROUP" | "INDIVIDUAL";
  groupId?: string | null;
  customPermissions?: Record<string, AccessLevel> | null;
}): Promise<OrgMemberAccess> {
  return apiFetch<OrgMemberAccess>("/usuarios/members", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateMemberAccess(
  memberId: string,
  data: {
    role?: "owner" | "admin" | "member";
    accessMode?: "GROUP" | "INDIVIDUAL";
    groupId?: string | null;
    customPermissions?: Record<string, AccessLevel> | null;
  },
): Promise<OrgMemberAccess> {
  return apiFetch<OrgMemberAccess>(`/usuarios/members/${memberId}/access`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function removeOrgMember(memberId: string): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(`/usuarios/members/${memberId}`, {
    method: "DELETE",
  });
}

export function listAccessGroups(): Promise<AccessGroup[]> {
  return apiFetch<AccessGroup[]>("/usuarios/groups");
}

export function createAccessGroup(data: {
  name: string;
  description?: string;
  permissions: Record<string, AccessLevel>;
}): Promise<AccessGroup> {
  return apiFetch<AccessGroup>("/usuarios/groups", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateAccessGroup(
  groupId: string,
  data: {
    name?: string;
    description?: string | null;
    permissions?: Record<string, AccessLevel>;
  },
): Promise<AccessGroup> {
  return apiFetch<AccessGroup>(`/usuarios/groups/${groupId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteAccessGroup(groupId: string): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(`/usuarios/groups/${groupId}`, {
    method: "DELETE",
  });
}
