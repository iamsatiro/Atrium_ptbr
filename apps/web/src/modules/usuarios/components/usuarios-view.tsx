"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Shield, Trash2, Users, X } from "lucide-react";
import {
  ACCESS_LEVELS,
  ACCESS_LEVEL_LABELS,
  APP_MODULES,
  APP_MODULE_LABELS,
  type AccessLevel,
  type AppModuleKey,
} from "@atrium/shared";
import { Badge, TableSkeleton, useConfirm, useToast } from "@/core";
import {
  createAccessGroup,
  createOrgMember,
  deleteAccessGroup,
  listAccessGroups,
  listOrgMembers,
  removeOrgMember,
  updateAccessGroup,
  updateMemberAccess,
} from "../api";
import type { AccessGroup, OrgMemberAccess } from "../types";

const DEFAULT_PERMS: Record<AppModuleKey, AccessLevel> = {
  dashboard: "VIEW",
  projetos: "EDIT",
  crm: "EDIT",
  financeiro: "NONE",
  cadastros: "NONE",
  usuarios: "NONE",
};

export function UsuariosView() {
  const toast = useToast();
  const confirm = useConfirm();

  const [tab, setTab] = useState<"members" | "groups">("members");
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<OrgMemberAccess[]>([]);
  const [groups, setGroups] = useState<AccessGroup[]>([]);

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"admin" | "member">("member");
  const [newMode, setNewMode] = useState<"GROUP" | "INDIVIDUAL">("GROUP");
  const [newGroupId, setNewGroupId] = useState("");
  const [newCustomPerms, setNewCustomPerms] = useState<Record<string, AccessLevel>>({
    ...DEFAULT_PERMS,
  });

  const [editingMember, setEditingMember] = useState<OrgMemberAccess | null>(null);
  const [editRole, setEditRole] = useState<"owner" | "admin" | "member">("member");
  const [editMode, setEditMode] = useState<"GROUP" | "INDIVIDUAL">("GROUP");
  const [editGroupId, setEditGroupId] = useState("");
  const [editCustomPerms, setEditCustomPerms] = useState<Record<string, AccessLevel>>({
    ...DEFAULT_PERMS,
  });

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<AccessGroup | null>(null);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [groupPerms, setGroupPerms] = useState<Record<string, AccessLevel>>({
    ...DEFAULT_PERMS,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, g] = await Promise.all([listOrgMembers(), listAccessGroups()]);
      setMembers(m);
      setGroups(g);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar usuários e grupos");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createOrgMember({
        name: newName,
        email: newEmail,
        password: newPassword || undefined,
        role: newRole,
        accessMode: newMode,
        groupId: newMode === "GROUP" ? newGroupId || null : null,
        customPermissions: newMode === "INDIVIDUAL" ? newCustomPerms : null,
      });
      toast.success("Usuário adicionado à organização.");
      setUserModalOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao adicionar usuário");
    }
  };

  const handleSaveMemberAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    try {
      await updateMemberAccess(editingMember.id, {
        role: editRole,
        accessMode: editMode,
        groupId: editMode === "GROUP" ? editGroupId || null : null,
        customPermissions: editMode === "INDIVIDUAL" ? editCustomPerms : null,
      });
      toast.success("Perfil de acesso atualizado.");
      setEditingMember(null);
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar acesso");
    }
  };

  const handleRemoveMember = async (member: OrgMemberAccess) => {
    const ok = await confirm({
      title: "Remover usuário",
      message: `Remover "${member.user.name}" desta organização?`,
      confirmLabel: "Remover",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await removeOrgMember(member.id);
      toast.success("Usuário removido.");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao remover usuário");
    }
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingGroup) {
        await updateAccessGroup(editingGroup.id, {
          name: groupName,
          description: groupDesc || null,
          permissions: groupPerms,
        });
        toast.success("Grupo atualizado.");
      } else {
        await createAccessGroup({
          name: groupName,
          description: groupDesc || undefined,
          permissions: groupPerms,
        });
        toast.success("Grupo criado.");
      }
      setGroupModalOpen(false);
      setEditingGroup(null);
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar grupo");
    }
  };

  const handleDeleteGroup = async (group: AccessGroup) => {
    const ok = await confirm({
      title: "Excluir grupo de acesso",
      message: `Excluir o grupo "${group.name}"?`,
      confirmLabel: "Excluir",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteAccessGroup(group.id);
      toast.success("Grupo excluído.");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir grupo");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Usuários &amp; Acessos</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Gerencie usuários, grupos de acesso e permissões por módulo.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {tab === "members" ? (
            <button
              type="button"
              onClick={() => setUserModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90"
            >
              <Plus size={16} />
              Novo Usuário
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingGroup(null);
                setGroupName("");
                setGroupDesc("");
                setGroupPerms({ ...DEFAULT_PERMS });
                setGroupModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90"
            >
              <Plus size={16} />
              Novo Grupo
            </button>
          )}
        </div>
      </div>

      <div className="border-b border-[var(--border)] flex gap-2">
        <button
          type="button"
          onClick={() => setTab("members")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === "members"
              ? "border-[var(--primary)] text-[var(--primary)]"
              : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`}
        >
          <Users size={15} />
          Usuários ({members.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("groups")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === "groups"
              ? "border-[var(--primary)] text-[var(--primary)]"
              : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`}
        >
          <Shield size={15} />
          Grupos de Acesso ({groups.length})
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : tab === "members" ? (
        <div className="border border-[var(--border)] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--muted)]/60 border-b border-[var(--border)] text-left text-xs text-[var(--muted-foreground)]">
              <tr>
                <th className="py-3 px-4 font-medium">Usuário</th>
                <th className="py-3 px-4 font-medium">Papel</th>
                <th className="py-3 px-4 font-medium">Perfil de Acesso</th>
                <th className="py-3 px-4 font-medium">Módulos Visíveis</th>
                <th className="py-3 px-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {members.map((m) => {
                const visibleMods = APP_MODULES.filter(
                  (mod) => m.effectivePermissions[mod] !== "NONE",
                );
                return (
                  <tr key={m.id} className="hover:bg-[var(--muted)]/30">
                    <td className="py-3 px-4">
                      <div className="font-medium">{m.user.name}</div>
                      <div className="text-xs text-[var(--muted-foreground)]">{m.user.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={m.role === "owner" ? "info" : "muted"}>{m.role}</Badge>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {m.accessMode === "INDIVIDUAL"
                        ? "Individual"
                        : m.groupName
                          ? `Grupo: ${m.groupName}`
                          : "Padrão do papel"}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {visibleMods.map((mod) => (
                          <Badge key={mod} variant="default" className="text-[10px]">
                            {APP_MODULE_LABELS[mod]} ({ACCESS_LEVEL_LABELS[m.effectivePermissions[mod]]})
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMember(m);
                          setEditRole(m.role as "owner" | "admin" | "member");
                          setEditMode(m.accessMode === "INDIVIDUAL" ? "INDIVIDUAL" : "GROUP");
                          setEditGroupId(m.groupId ?? "");
                          setEditCustomPerms({
                            ...DEFAULT_PERMS,
                            ...(m.customPermissions ?? {}),
                          });
                        }}
                        className="px-2.5 py-1 text-xs border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
                      >
                        Configurar Acesso
                      </button>
                      {m.role !== "owner" && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m)}
                          className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--muted-foreground)] hover:text-red-600"
                          title="Remover usuário"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((g) => (
            <div
              key={g.id}
              className="border border-[var(--border)] rounded-xl p-5 space-y-3 bg-[var(--background)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-sm">{g.name}</h3>
                  {g.description && (
                    <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                      {g.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGroup(g);
                      setGroupName(g.name);
                      setGroupDesc(g.description ?? "");
                      setGroupPerms({ ...DEFAULT_PERMS, ...(g.permissions ?? {}) });
                      setGroupModalOpen(true);
                    }}
                    className="px-2.5 py-1 text-xs border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteGroup(g)}
                    className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--muted-foreground)] hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {APP_MODULES.map((mod) => {
                  const lvl = (g.permissions?.[mod] ?? "NONE") as AccessLevel;
                  return (
                    <Badge key={mod} variant={lvl === "NONE" ? "muted" : "info"} className="text-[10px]">
                      {APP_MODULE_LABELS[mod]}: {ACCESS_LEVEL_LABELS[lvl]}
                    </Badge>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Novo Usuário */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="text-base font-semibold">Novo Usuário</h3>
              <button type="button" onClick={() => setUserModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium">Nome *</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">E-mail *</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium">Senha (novo usuário)</label>
                  <input
                    type="password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mín. 8 caracteres"
                    className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Papel</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as "admin" | "member")}
                    className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  >
                    <option value="member">Membro</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Modo de Acesso</label>
                <select
                  value={newMode}
                  onChange={(e) => setNewMode(e.target.value as "GROUP" | "INDIVIDUAL")}
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                >
                  <option value="GROUP">Por Grupo de Acesso</option>
                  <option value="INDIVIDUAL">Perfil Individual</option>
                </select>
              </div>
              {newMode === "GROUP" ? (
                <div className="space-y-1">
                  <label className="text-xs font-medium">Grupo</label>
                  <select
                    value={newGroupId}
                    onChange={(e) => setNewGroupId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  >
                    <option value="">Padrão do papel</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-2">
                  {APP_MODULES.map((mod) => (
                    <div key={mod} className="flex items-center justify-between text-xs">
                      <span>{APP_MODULE_LABELS[mod]}</span>
                      <select
                        value={newCustomPerms[mod] ?? "NONE"}
                        onChange={(e) =>
                          setNewCustomPerms((prev) => ({
                            ...prev,
                            [mod]: e.target.value as AccessLevel,
                          }))
                        }
                        className="px-2 py-1 border border-[var(--border)] rounded bg-[var(--background)]"
                      >
                        {ACCESS_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {ACCESS_LEVEL_LABELS[lvl]}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Configurar Acesso do Membro */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="text-base font-semibold">
                Acesso: {editingMember.user.name}
              </h3>
              <button type="button" onClick={() => setEditingMember(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveMemberAccess} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium">Papel</label>
                  <select
                    value={editRole}
                    onChange={(e) =>
                      setEditRole(e.target.value as "owner" | "admin" | "member")
                    }
                    className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  >
                    <option value="member">Membro</option>
                    <option value="admin">Admin</option>
                    <option value="owner">Owner</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Modo de Acesso</label>
                  <select
                    value={editMode}
                    onChange={(e) =>
                      setEditMode(e.target.value as "GROUP" | "INDIVIDUAL")
                    }
                    className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  >
                    <option value="GROUP">Por Grupo</option>
                    <option value="INDIVIDUAL">Individual</option>
                  </select>
                </div>
              </div>
              {editMode === "GROUP" ? (
                <div className="space-y-1">
                  <label className="text-xs font-medium">Grupo de Acesso</label>
                  <select
                    value={editGroupId}
                    onChange={(e) => setEditGroupId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  >
                    <option value="">Padrão do papel</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-2">
                  {APP_MODULES.map((mod) => (
                    <div key={mod} className="flex items-center justify-between text-xs">
                      <span>{APP_MODULE_LABELS[mod]}</span>
                      <select
                        value={editCustomPerms[mod] ?? "NONE"}
                        onChange={(e) =>
                          setEditCustomPerms((prev) => ({
                            ...prev,
                            [mod]: e.target.value as AccessLevel,
                          }))
                        }
                        className="px-2 py-1 border border-[var(--border)] rounded bg-[var(--background)]"
                      >
                        {ACCESS_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {ACCESS_LEVEL_LABELS[lvl]}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg"
                >
                  Salvar Acesso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Grupo de Acesso */}
      {groupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="text-base font-semibold">
                {editingGroup ? "Editar Grupo de Acesso" : "Novo Grupo de Acesso"}
              </h3>
              <button type="button" onClick={() => setGroupModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveGroup} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium">Nome do Grupo *</label>
                <input
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Ex: Engenharia, Comercial, Financeiro"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Descrição</label>
                <input
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                <p className="text-xs font-semibold">Permissões por Módulo</p>
                {APP_MODULES.map((mod) => (
                  <div key={mod} className="flex items-center justify-between text-xs">
                    <span>{APP_MODULE_LABELS[mod]}</span>
                    <select
                      value={groupPerms[mod] ?? "NONE"}
                      onChange={(e) =>
                        setGroupPerms((prev) => ({
                          ...prev,
                          [mod]: e.target.value as AccessLevel,
                        }))
                      }
                      className="px-2 py-1 border border-[var(--border)] rounded bg-[var(--background)]"
                    >
                      {ACCESS_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {ACCESS_LEVEL_LABELS[lvl]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setGroupModalOpen(false)}
                  className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg"
                >
                  Salvar Grupo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
