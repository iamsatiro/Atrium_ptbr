"use client";

import { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useConfirm, useToast } from "@/core";
import {
  createChecklistGroup,
  createChecklistItem,
  deleteChecklistGroup,
  deleteChecklistItem,
  updateChecklistItem,
} from "../api";
import type { ChecklistGroup, ChecklistItem } from "../types";

export function ProjectChecklistTab({
  projectId,
  groups,
  onChange,
}: {
  projectId: string;
  groups: ChecklistGroup[];
  onChange: (groups: ChecklistGroup[]) => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();

  const [newGroupTitle, setNewGroupTitle] = useState("");
  const [newItemTitles, setNewItemTitles] = useState<Record<string, string>>({});
  const [addingGroup, setAddingGroup] = useState(false);

  const totalItems = groups.reduce((acc, g) => acc + g.items.length, 0);
  const doneItems = groups.reduce(
    (acc, g) => acc + g.items.filter((i) => i.concluido).length,
    0,
  );
  const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

  const handleAddGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupTitle.trim()) return;
    setAddingGroup(true);
    try {
      const created = await createChecklistGroup(projectId, newGroupTitle.trim());
      onChange([...groups, created]);
      setNewGroupTitle("");
      toast.success("Grupo adicionado!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar grupo");
    } finally {
      setAddingGroup(false);
    }
  };

  const handleDeleteGroup = async (group: ChecklistGroup) => {
    const ok = await confirm({
      title: "Excluir grupo",
      message: `Excluir "${group.titulo}" e todos os seus itens?`,
      confirmLabel: "Excluir",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteChecklistGroup(projectId, group.id);
      onChange(groups.filter((g) => g.id !== group.id));
      toast.success("Grupo removido.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao remover grupo");
    }
  };

  const handleAddItem = async (groupId: string) => {
    const titulo = (newItemTitles[groupId] ?? "").trim();
    if (!titulo) return;
    try {
      const item = await createChecklistItem(projectId, groupId, titulo);
      onChange(
        groups.map((g) =>
          g.id === groupId ? { ...g, items: [...g.items, item] } : g,
        ),
      );
      setNewItemTitles((prev) => ({ ...prev, [groupId]: "" }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao adicionar item");
    }
  };

  const handleToggleItem = async (groupId: string, item: ChecklistItem) => {
    const nextValue = !item.concluido;
    // Atualização otimista
    onChange(
      groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              items: g.items.map((i) =>
                i.id === item.id ? { ...i, concluido: nextValue } : i,
              ),
            }
          : g,
      ),
    );
    try {
      await updateChecklistItem(projectId, item.id, { concluido: nextValue });
    } catch (err) {
      // Reverte em caso de falha
      onChange(
        groups.map((g) =>
          g.id === groupId
            ? {
                ...g,
                items: g.items.map((i) =>
                  i.id === item.id ? { ...i, concluido: item.concluido } : i,
                ),
              }
            : g,
        ),
      );
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar item");
    }
  };

  const handleDeleteItem = async (groupId: string, itemId: string) => {
    try {
      await deleteChecklistItem(projectId, itemId);
      onChange(
        groups.map((g) =>
          g.id === groupId
            ? { ...g, items: g.items.filter((i) => i.id !== itemId) }
            : g,
        ),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao remover item");
    }
  };

  return (
    <div className="space-y-6">
      {/* Barra de progresso geral */}
      <div className="border border-[var(--border)] rounded-xl p-5 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">Progresso Geral do Checklist</span>
          <span className="text-[var(--muted-foreground)]">
            <strong className="text-[var(--foreground)]">{doneItems}</strong> de{" "}
            {totalItems} concluídos ({pct}%)
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-[var(--muted)] overflow-hidden">
          <div
            className="h-full bg-[var(--primary)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Grupos */}
      <div className="space-y-4">
        {groups.map((group) => {
          const gDone = group.items.filter((i) => i.concluido).length;
          return (
            <div
              key={group.id}
              className="border border-[var(--border)] rounded-xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 bg-[var(--muted)]/50 border-b border-[var(--border)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <h3 className="text-sm font-semibold truncate">{group.titulo}</h3>
                  <span className="text-[11px] text-[var(--muted-foreground)] shrink-0">
                    {gDone}/{group.items.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteGroup(group)}
                  className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--muted-foreground)] hover:text-red-600"
                  title="Excluir grupo"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="divide-y divide-[var(--border)]">
                {group.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--muted)]/20 group"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleItem(group.id, item)}
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        item.concluido
                          ? "bg-[var(--primary)] border-[var(--primary)] text-white"
                          : "border-[var(--border)] hover:border-[var(--primary)]"
                      }`}
                      aria-label={item.concluido ? "Desmarcar item" : "Marcar item como concluído"}
                    >
                      {item.concluido && <Check size={12} />}
                    </button>
                    <span
                      className={`text-sm flex-1 ${
                        item.concluido
                          ? "line-through text-[var(--muted-foreground)]"
                          : ""
                      }`}
                    >
                      {item.titulo}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(group.id, item.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/10 text-[var(--muted-foreground)] hover:text-red-600 transition-opacity"
                      title="Excluir item"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}

                {/* Novo item */}
                <div className="flex items-center gap-2 px-4 py-2.5 bg-[var(--background)]">
                  <input
                    type="text"
                    value={newItemTitles[group.id] ?? ""}
                    onChange={(e) =>
                      setNewItemTitles((prev) => ({
                        ...prev,
                        [group.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleAddItem(group.id);
                      }
                    }}
                    placeholder="Adicionar item ao grupo..."
                    className="flex-1 text-sm bg-transparent focus:outline-none placeholder:text-[var(--muted-foreground)]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleAddItem(group.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
                  >
                    <Plus size={13} />
                    Adicionar
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Novo grupo */}
      <form
        onSubmit={handleAddGroup}
        className="flex flex-col sm:flex-row gap-2 border border-dashed border-[var(--border)] rounded-xl p-4"
      >
        <input
          type="text"
          value={newGroupTitle}
          onChange={(e) => setNewGroupTitle(e.target.value)}
          placeholder="Título de um novo grupo de checklist..."
          className="flex-1 px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
        />
        <button
          type="submit"
          disabled={addingGroup || !newGroupTitle.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50"
        >
          <Plus size={15} />
          Novo Grupo
        </button>
      </form>
    </div>
  );
}
