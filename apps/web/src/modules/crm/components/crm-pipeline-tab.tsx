"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  CRM_OPPORTUNITY_STAGES,
  CRM_OPPORTUNITY_STAGE_LABELS,
  type CrmOpportunityStageValue,
} from "@atrium/shared";
import { Badge, formatCurrency, useConfirm, useToast } from "@/core";
import {
  createCrmOpportunity,
  deleteCrmOpportunity,
  listClients,
  listCrmOpportunities,
  updateCrmOpportunity,
} from "../api";
import type { Client, CrmOpportunity } from "../types";

export function CrmPipelineTab() {
  const toast = useToast();
  const confirm = useConfirm();

  const [items, setItems] = useState<CrmOpportunity[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [titulo, setTitulo] = useState("");
  const [clientId, setClientId] = useState("");
  const [valor, setValor] = useState("");
  const [estagio, setEstagio] = useState<CrmOpportunityStageValue>("PROSPECCAO");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [opps, clis] = await Promise.all([listCrmOpportunities(), listClients()]);
      setItems(opps);
      setClients(clis);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar pipeline");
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
      const parsedVal = valor.trim() ? Number(valor.replace(",", ".")) : null;
      await createCrmOpportunity({
        titulo,
        clientId: clientId || null,
        valor: parsedVal && !Number.isNaN(parsedVal) ? parsedVal : null,
        estagio,
      });
      toast.success("Oportunidade criada.");
      setModalOpen(false);
      setTitulo("");
      setClientId("");
      setValor("");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar oportunidade");
    }
  };

  const handleStageChange = async (opp: CrmOpportunity, nextStage: string) => {
    try {
      const updated = await updateCrmOpportunity(opp.id, { estagio: nextStage });
      setItems((prev) => prev.map((i) => (i.id === opp.id ? updated : i)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao mover oportunidade");
    }
  };

  const handleDelete = async (opp: CrmOpportunity) => {
    const ok = await confirm({
      title: "Excluir oportunidade",
      message: `Excluir "${opp.titulo}"?`,
      confirmLabel: "Excluir",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteCrmOpportunity(opp.id);
      setItems((prev) => prev.filter((i) => i.id !== opp.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir oportunidade");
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
          Nova Oportunidade
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-[var(--muted-foreground)]">Carregando pipeline...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {CRM_OPPORTUNITY_STAGES.map((stage) => {
            const stageItems = items.filter((i) => i.estagio === stage);
            const total = stageItems.reduce((acc, i) => acc + (i.valor ?? 0), 0);
            return (
              <div
                key={stage}
                className="border border-[var(--border)] rounded-xl p-3 bg-[var(--muted)]/20 space-y-3 min-h-[260px]"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold truncate">
                      {CRM_OPPORTUNITY_STAGE_LABELS[stage]}
                    </span>
                    <Badge variant="muted">{stageItems.length}</Badge>
                  </div>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    {formatCurrency(total)}
                  </p>
                </div>

                <div className="space-y-2">
                  {stageItems.map((opp) => (
                    <div
                      key={opp.id}
                      className="border border-[var(--border)] rounded-lg p-2.5 bg-[var(--background)] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <p className="text-xs font-medium leading-snug">{opp.titulo}</p>
                        <button
                          type="button"
                          onClick={() => handleDelete(opp)}
                          className="p-1 text-[var(--muted-foreground)] hover:text-red-600"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      {opp.client && (
                        <p className="text-[11px] text-[var(--muted-foreground)] truncate">
                          {opp.client.nome}
                        </p>
                      )}
                      {opp.valor !== null && (
                        <p className="text-xs font-semibold text-emerald-600">
                          {formatCurrency(opp.valor)}
                        </p>
                      )}
                      <select
                        value={opp.estagio}
                        onChange={(e) => handleStageChange(opp, e.target.value)}
                        className="w-full px-2 py-1 text-[11px] border border-[var(--border)] rounded bg-[var(--background)]"
                      >
                        {CRM_OPPORTUNITY_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {CRM_OPPORTUNITY_STAGE_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="text-base font-semibold">Nova Oportunidade</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3">
              <input
                required
                placeholder="Título da oportunidade *"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              >
                <option value="">Cliente (opcional)</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Valor estimado (R$)"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
              <select
                value={estagio}
                onChange={(e) => setEstagio(e.target.value as CrmOpportunityStageValue)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              >
                {CRM_OPPORTUNITY_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {CRM_OPPORTUNITY_STAGE_LABELS[st]}
                  </option>
                ))}
              </select>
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
                  Criar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
