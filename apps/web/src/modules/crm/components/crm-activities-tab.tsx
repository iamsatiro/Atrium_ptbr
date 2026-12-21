"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, Plus, Trash2, X } from "lucide-react";
import {
  CRM_ACTIVITY_TYPES,
  CRM_ACTIVITY_TYPE_LABELS,
  type CrmActivityTypeValue,
} from "@atrium/shared";
import { Badge, EmptyState, useToast } from "@/core";
import {
  createCrmActivity,
  deleteCrmActivity,
  listCrmActivities,
  updateCrmActivity,
} from "../api";
import type { CrmActivity } from "../types";

export function CrmActivitiesTab() {
  const toast = useToast();
  const [items, setItems] = useState<CrmActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [tipo, setTipo] = useState<CrmActivityTypeValue>("TAREFA");
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listCrmActivities());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar atividades");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCrmActivity({ tipo, titulo, descricao });
      toast.success("Atividade registrada.");
      setModalOpen(false);
      setTitulo("");
      setDescricao("");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar atividade");
    }
  };

  const toggleDone = async (act: CrmActivity) => {
    try {
      const updated = await updateCrmActivity(act.id, { concluida: !act.concluida });
      setItems((prev) => prev.map((i) => (i.id === act.id ? updated : i)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar atividade");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCrmActivity(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir atividade");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90"
        >
          <Plus size={16} />
          Nova Atividade
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-[var(--muted-foreground)]">Carregando atividades...</p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="Nenhuma atividade comercial"
          description="Registre ligações, reuniões, e-mails e tarefas de acompanhamento."
        />
      ) : (
        <div className="border border-[var(--border)] rounded-xl divide-y divide-[var(--border)]">
          {items.map((act) => (
            <div key={act.id} className="p-4 flex items-center justify-between gap-3">
              <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                <input
                  type="checkbox"
                  checked={act.concluida}
                  onChange={() => toggleDone(act)}
                  className="mt-1 accent-[var(--primary)]"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="muted">
                      {CRM_ACTIVITY_TYPE_LABELS[act.tipo as CrmActivityTypeValue] ?? act.tipo}
                    </Badge>
                    <span
                      className={`text-sm font-medium ${
                        act.concluida ? "line-through text-[var(--muted-foreground)]" : ""
                      }`}
                    >
                      {act.titulo}
                    </span>
                  </div>
                  {act.descricao && (
                    <p className="text-xs text-[var(--muted-foreground)] mt-1">
                      {act.descricao}
                    </p>
                  )}
                </div>
              </label>
              <button
                type="button"
                onClick={() => handleDelete(act.id)}
                className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--muted-foreground)] hover:text-red-600"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="text-base font-semibold">Nova Atividade</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3">
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value as CrmActivityTypeValue)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              >
                {CRM_ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {CRM_ACTIVITY_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Título *"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
              <textarea
                rows={3}
                placeholder="Descrição / observações"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg"
                >
                  Registrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
