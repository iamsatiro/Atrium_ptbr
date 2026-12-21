"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Flame,
  Layers,
  Pencil,
  Plus,
  Tag as TagIcon,
  Trash2,
  X,
} from "lucide-react";
import { Badge, cn, useConfirm, useToast } from "@/core";
import {
  createProjectService,
  createProjectTag,
  createProjectType,
  listProjectServices,
  listProjectTags,
  listProjectTypes,
  removeProjectService,
  removeProjectTag,
  removeProjectType,
  updateProjectService,
  updateProjectTag,
  updateProjectType,
} from "../api";
import type {
  ProjectServiceItem,
  ProjectTag,
  ProjectType,
} from "../types";

type TabId = "tags" | "types" | "services";

const PRESET_COLORS = [
  "#0f766e",
  "#2563eb",
  "#d97706",
  "#dc2626",
  "#7c3aed",
  "#059669",
  "#db2777",
  "#475569",
];

export function CadastrosView() {
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState<TabId>("tags");
  const [loading, setLoading] = useState(true);

  const [tags, setTags] = useState<ProjectTag[]>([]);
  const [types, setTypes] = useState<ProjectType[]>([]);
  const [services, setServices] = useState<ProjectServiceItem[]>([]);

  // Form states
  const [tagName, setTagName] = useState("");
  const [tagColor, setTagColor] = useState("#0f766e");
  const [typeName, setTypeName] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [serviceOrder, setServiceOrder] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("#0f766e");
  const [editOrder, setEditOrder] = useState("0");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [t, tp, s] = await Promise.all([
        listProjectTags(),
        listProjectTypes(),
        listProjectServices(),
      ]);
      setTags(t);
      setTypes(tp);
      setServices(s);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar cadastros");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const startEdit = (item: { id: string; name: string; color?: string; sortOrder?: number }) => {
    setEditingId(item.id);
    setEditName(item.name);
    if (item.color) setEditColor(item.color);
    if (item.sortOrder !== undefined) setEditOrder(String(item.sortOrder));
  };

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;
    setSubmitting(true);
    try {
      const created = await createProjectTag({ name: tagName.trim(), color: tagColor });
      setTags((prev) => [...prev, created]);
      setTagName("");
      toast.success("TAG criada!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar TAG");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typeName.trim()) return;
    setSubmitting(true);
    try {
      const created = await createProjectType({ name: typeName.trim() });
      setTypes((prev) => [...prev, created]);
      setTypeName("");
      toast.success("Tipo de projeto criado!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar tipo de projeto");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceName.trim()) return;
    setSubmitting(true);
    try {
      const parsedOrder = serviceOrder.trim() ? Number(serviceOrder) : undefined;
      const created = await createProjectService({
        name: serviceName.trim(),
        sortOrder: Number.isFinite(parsedOrder) ? parsedOrder : undefined,
      });
      setServices((prev) =>
        [...prev, created].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
      );
      setServiceName("");
      setServiceOrder("");
      toast.success("Serviço adicionado!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar serviço");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (kind: TabId, id: string) => {
    if (!editName.trim()) return;
    try {
      if (kind === "tags") {
        const updated = await updateProjectTag(id, { name: editName.trim(), color: editColor });
        setTags((prev) => prev.map((t) => (t.id === id ? updated : t)));
      } else if (kind === "types") {
        const updated = await updateProjectType(id, { name: editName.trim() });
        setTypes((prev) => prev.map((t) => (t.id === id ? updated : t)));
      } else {
        const order = Number(editOrder);
        const updated = await updateProjectService(id, {
          name: editName.trim(),
          sortOrder: Number.isFinite(order) && order >= 0 ? order : undefined,
        });
        setServices((prev) =>
          prev
            .map((s) => (s.id === id ? updated : s))
            .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
        );
      }
      setEditingId(null);
      toast.success("Registro atualizado!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar");
    }
  };

  const handleToggleActive = async (kind: TabId, id: string, current: boolean) => {
    try {
      if (kind === "tags") {
        const updated = await updateProjectTag(id, { active: !current });
        setTags((prev) => prev.map((t) => (t.id === id ? updated : t)));
      } else if (kind === "types") {
        const updated = await updateProjectType(id, { active: !current });
        setTypes((prev) => prev.map((t) => (t.id === id ? updated : t)));
      } else {
        const updated = await updateProjectService(id, { active: !current });
        setServices((prev) => prev.map((s) => (s.id === id ? updated : s)));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao alterar status");
    }
  };

  const handleDelete = async (kind: TabId, id: string, name: string) => {
    const ok = await confirm({
      title: "Remover cadastro",
      message: `Deseja remover "${name}"? Se já estiver vinculado a algum projeto, ele será apenas inativado.`,
      confirmLabel: "Confirmar",
      variant: "danger",
    });
    if (!ok) return;
    try {
      const res =
        kind === "tags"
          ? await removeProjectTag(id)
          : kind === "types"
            ? await removeProjectType(id)
            : await removeProjectService(id);

      if (res.action === "deactivated") {
        toast.info("Item vinculado a projetos foi inativado em vez de excluído.");
        if (kind === "tags") setTags((p) => p.map((x) => (x.id === id ? { ...x, active: false } : x)));
        if (kind === "types") setTypes((p) => p.map((x) => (x.id === id ? { ...x, active: false } : x)));
        if (kind === "services") setServices((p) => p.map((x) => (x.id === id ? { ...x, active: false } : x)));
      } else {
        toast.success("Item removido!");
        if (kind === "tags") setTags((p) => p.filter((x) => x.id !== id));
        if (kind === "types") setTypes((p) => p.filter((x) => x.id !== id));
        if (kind === "services") setServices((p) => p.filter((x) => x.id !== id));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao remover item");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Cadastros Auxiliares</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
          Gerencie TAGs, Tipos de Projeto e Serviços disponíveis na criação e edição de projetos.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-3">
        {(
          [
            { id: "tags", label: `TAGs (${tags.length})`, icon: TagIcon },
            { id: "types", label: `Tipos de Projeto (${types.length})`, icon: Layers },
            { id: "services", label: `Serviços de Projeto (${services.length})`, icon: Flame },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setEditingId(null);
            }}
            className={cn(
              "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors",
              tab === id
                ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                : "bg-[var(--muted)]/50 text-[var(--muted-foreground)] hover:text-[var(--foreground)]",
            )}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--muted-foreground)]">
          Carregando cadastros...
        </div>
      ) : (
        <>
          {/* TAB: TAGs */}
          {tab === "tags" && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateTag}
                className="border border-[var(--border)] rounded-xl p-4 bg-[var(--muted)]/20 flex flex-wrap items-end gap-3"
              >
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-medium mb-1">Nome da TAG</label>
                  <input
                    type="text"
                    value={tagName}
                    onChange={(e) => setTagName(e.target.value)}
                    placeholder="Ex.: Urgente, Grande Porte, Renovação"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Cor</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={tagColor}
                      onChange={(e) => setTagColor(e.target.value)}
                      className="h-9 w-11 rounded border border-[var(--border)] bg-transparent cursor-pointer p-0.5"
                      aria-label="Selecionar cor da TAG"
                    />
                    <div className="flex gap-1">
                      {PRESET_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setTagColor(c)}
                          className={cn(
                            "w-5 h-5 rounded-full border transition-transform",
                            tagColor === c ? "scale-110 ring-2 ring-[var(--primary)]" : "border-white/20",
                          )}
                          style={{ backgroundColor: c }}
                          aria-label={`Cor ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium hover:opacity-90 disabled:opacity-50"
                >
                  <Plus size={16} />
                  Adicionar TAG
                </button>
              </form>

              <div className="border border-[var(--border)] rounded-xl divide-y divide-[var(--border)]">
                {tags.length === 0 ? (
                  <p className="p-6 text-center text-sm text-[var(--muted-foreground)]">
                    Nenhuma TAG cadastrada ainda.
                  </p>
                ) : (
                  tags.map((item) => (
                    <div key={item.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                      {editingId === item.id ? (
                        <div className="flex flex-wrap items-center gap-2 flex-1">
                          <input
                            type="color"
                            value={editColor}
                            onChange={(e) => setEditColor(e.target.value)}
                            className="h-8 w-10 rounded border border-[var(--border)] bg-transparent cursor-pointer"
                          />
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] flex-1 min-w-[160px]"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveEdit("tags", item.id)}
                            className="p-1.5 rounded-lg bg-emerald-600 text-white hover:opacity-90"
                            aria-label="Salvar"
                          >
                            <Check size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-lg hover:bg-[var(--muted)]"
                            aria-label="Cancelar"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-white"
                              style={{ backgroundColor: item.color }}
                            >
                              {item.name}
                            </span>
                            {!item.active && <Badge variant="muted">Inativa</Badge>}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleToggleActive("tags", item.id, item.active)}
                              className="text-xs px-2.5 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
                            >
                              {item.active ? "Desativar" : "Ativar"}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="p-1.5 rounded-lg hover:bg-[var(--muted)]"
                              aria-label="Editar"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete("tags", item.id, item.name)}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-500/10"
                              aria-label="Excluir"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB: Tipos de Projeto */}
          {tab === "types" && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateType}
                className="border border-[var(--border)] rounded-xl p-4 bg-[var(--muted)]/20 flex flex-wrap items-end gap-3"
              >
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-xs font-medium mb-1">Nome do Tipo de Projeto</label>
                  <input
                    type="text"
                    value={typeName}
                    onChange={(e) => setTypeName(e.target.value)}
                    placeholder="Ex.: Galpão Logístico, Condomínio Residencial, Clínica"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium hover:opacity-90 disabled:opacity-50"
                >
                  <Plus size={16} />
                  Adicionar Tipo
                </button>
              </form>

              <div className="border border-[var(--border)] rounded-xl divide-y divide-[var(--border)]">
                {types.length === 0 ? (
                  <p className="p-6 text-center text-sm text-[var(--muted-foreground)]">
                    Nenhum tipo de projeto cadastrado ainda.
                  </p>
                ) : (
                  types.map((item) => (
                    <div key={item.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                      {editingId === item.id ? (
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="px-2.5 py-1.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] flex-1"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveEdit("types", item.id)}
                            className="p-1.5 rounded-lg bg-emerald-600 text-white hover:opacity-90"
                            aria-label="Salvar"
                          >
                            <Check size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-lg hover:bg-[var(--muted)]"
                            aria-label="Cancelar"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-medium">{item.name}</span>
                            {!item.active && <Badge variant="muted">Inativo</Badge>}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleToggleActive("types", item.id, item.active)}
                              className="text-xs px-2.5 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
                            >
                              {item.active ? "Desativar" : "Ativar"}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="p-1.5 rounded-lg hover:bg-[var(--muted)]"
                              aria-label="Editar"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete("types", item.id, item.name)}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-500/10"
                              aria-label="Excluir"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB: Serviços de Projeto */}
          {tab === "services" && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateService}
                className="border border-[var(--border)] rounded-xl p-4 bg-[var(--muted)]/20 flex flex-wrap items-end gap-3"
              >
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-xs font-medium mb-1">Nome do Serviço</label>
                  <input
                    type="text"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    placeholder="Ex.: Controle de Fumaça, Chuveiros Automáticos"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)]"
                    required
                  />
                </div>
                <div className="w-24">
                  <label className="block text-xs font-medium mb-1">Ordem</label>
                  <input
                    type="number"
                    min={0}
                    value={serviceOrder}
                    onChange={(e) => setServiceOrder(e.target.value)}
                    placeholder="100"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium hover:opacity-90 disabled:opacity-50"
                >
                  <Plus size={16} />
                  Adicionar Serviço
                </button>
              </form>

              <div className="border border-[var(--border)] rounded-xl divide-y divide-[var(--border)]">
                {services.map((item) => (
                  <div key={item.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                    {editingId === item.id ? (
                      <div className="flex flex-wrap items-center gap-2 flex-1">
                        <input
                          type="number"
                          min={0}
                          value={editOrder}
                          onChange={(e) => setEditOrder(e.target.value)}
                          className="w-20 px-2.5 py-1.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)]"
                        />
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="px-2.5 py-1.5 text-sm rounded-lg border border-[var(--border)] bg-[var(--background)] flex-1 min-w-[160px]"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveEdit("services", item.id)}
                          className="p-1.5 rounded-lg bg-emerald-600 text-white hover:opacity-90"
                          aria-label="Salvar"
                        >
                          <Check size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1.5 rounded-lg hover:bg-[var(--muted)]"
                          aria-label="Cancelar"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-mono text-[var(--muted-foreground)] w-7">
                            #{item.sortOrder}
                          </span>
                          <span className={cn("text-sm font-medium", !item.active && "line-through text-[var(--muted-foreground)]")}>
                            {item.name}
                          </span>
                          <Badge variant={item.active ? "success" : "muted"}>
                            {item.active ? "Ativo nos projetos" : "Inativo"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleActive("services", item.id, item.active)}
                            className="text-xs px-2.5 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
                          >
                            {item.active ? "Desativar" : "Ativar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="p-1.5 rounded-lg hover:bg-[var(--muted)]"
                            aria-label="Editar"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete("services", item.id, item.name)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-500/10"
                            aria-label="Excluir"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

    </div>
  );
}
