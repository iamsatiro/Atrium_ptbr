"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRightCircle, Plus, Trash2, UserPlus, X } from "lucide-react";
import {
  CRM_LEAD_STATUSES,
  CRM_LEAD_STATUS_LABELS,
  type CrmLeadStatusValue,
} from "@atrium/shared";
import { Badge, EmptyState, TableSkeleton, useConfirm, useToast } from "@/core";
import {
  convertCrmLead,
  createCrmLead,
  deleteCrmLead,
  listCrmLeads,
} from "../api";
import type { CrmLead } from "../types";

export function CrmLeadsTab({ onConverted }: { onConverted?: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();

  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [nome, setNome] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [origem, setOrigem] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setLeads(await listCrmLeads(statusFilter || undefined));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar leads");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCrmLead({ nome, empresa, email, telefone, origem });
      toast.success("Lead criado.");
      setModalOpen(false);
      setNome("");
      setEmpresa("");
      setEmail("");
      setTelefone("");
      setOrigem("");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar lead");
    }
  };

  const handleConvert = async (lead: CrmLead) => {
    const ok = await confirm({
      title: "Converter Lead em Cliente",
      message: `Converter "${lead.nome}" em Cliente e criar oportunidade no Pipeline?`,
      confirmLabel: "Converter",
    });
    if (!ok) return;
    try {
      await convertCrmLead(lead.id, { createOpportunity: true });
      toast.success("Lead convertido em Cliente e Oportunidade!");
      void load();
      onConverted?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao converter lead");
    }
  };

  const handleDelete = async (lead: CrmLead) => {
    const ok = await confirm({
      title: "Excluir lead",
      message: `Excluir "${lead.nome}"?`,
      confirmLabel: "Excluir",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteCrmLead(lead.id);
      toast.success("Lead excluído.");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir lead");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
        >
          <option value="">Todos os status</option>
          {CRM_LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {CRM_LEAD_STATUS_LABELS[s]}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90"
        >
          <Plus size={16} />
          Novo Lead
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : leads.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title="Nenhum lead encontrado"
          description="Cadastre leads comerciais para qualificar e converter em clientes."
        />
      ) : (
        <div className="border border-[var(--border)] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--muted)]/60 border-b border-[var(--border)] text-left text-xs text-[var(--muted-foreground)]">
              <tr>
                <th className="py-3 px-4 font-medium">Nome / Empresa</th>
                <th className="py-3 px-4 font-medium">Contato</th>
                <th className="py-3 px-4 font-medium">Origem</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-[var(--muted)]/30">
                  <td className="py-3 px-4">
                    <div className="font-medium">{lead.nome}</div>
                    {lead.empresa && (
                      <div className="text-xs text-[var(--muted-foreground)]">{lead.empresa}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-[var(--muted-foreground)]">
                    <div>{lead.email || "—"}</div>
                    <div>{lead.telefone || ""}</div>
                  </td>
                  <td className="py-3 px-4 text-xs">{lead.origem || "—"}</td>
                  <td className="py-3 px-4">
                    <Badge variant={lead.status === "CONVERTIDO" ? "success" : "info"}>
                      {CRM_LEAD_STATUS_LABELS[lead.status as CrmLeadStatusValue] ?? lead.status}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right space-x-1">
                    {lead.status !== "CONVERTIDO" && (
                      <button
                        type="button"
                        onClick={() => handleConvert(lead)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
                        title="Converter em Cliente"
                      >
                        <ArrowRightCircle size={13} />
                        Converter
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(lead)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--muted-foreground)] hover:text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="text-base font-semibold">Novo Lead</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3">
              <input
                required
                placeholder="Nome do contato *"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
              <input
                placeholder="Empresa / Condomínio"
                value={empresa}
                onChange={(e) => setEmpresa(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
              <input
                type="email"
                placeholder="E-mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
              <input
                placeholder="Telefone / WhatsApp"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
              <input
                placeholder="Origem (Indicação, Google, Instagram...)"
                value={origem}
                onChange={(e) => setOrigem(e.target.value)}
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
                  Criar Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
