"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, Plus, X } from "lucide-react";
import {
  CONTRACT_STATUSES,
  CONTRACT_STATUS_LABELS,
  type ContractStatus,
} from "@atrium/shared";
import {
  Badge,
  EmptyState,
  TableSkeleton,
  formatCurrency,
  formatDate,
  useToast,
} from "@/core";
import { listClients, type Client } from "@/modules/crm";
import { createContract, listContracts } from "../api";
import type { Contract } from "../types";

export function FinanceiroView() {
  const toast = useToast();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [clientId, setClientId] = useState("");
  const [valor, setValor] = useState("");
  const [dataContrato, setDataContrato] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [status, setStatus] = useState<string>("ATIVO");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ctrData, cliData] = await Promise.all([
        listContracts(),
        listClients(),
      ]);
      setContracts(ctrData);
      setClients(cliData);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar contratos");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) {
      toast.error("Selecione um cliente.");
      return;
    }
    const parsedValor = Number(valor.replace(",", "."));
    if (Number.isNaN(parsedValor) || parsedValor < 0) {
      toast.error("Informe um valor válido.");
      return;
    }
    setSaving(true);
    try {
      await createContract({
        clientId,
        valor: parsedValor,
        dataContrato,
        status,
      });
      toast.success("Contrato criado!");
      setModalOpen(false);
      setClientId("");
      setValor("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao criar contrato");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Financeiro</h1>
            <Badge variant="muted">Schema Base</Badge>
          </div>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Base de contratos para vínculo opcional com os projetos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus size={16} />
          Novo Contrato
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : contracts.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nenhum contrato cadastrado"
          description="Este módulo está preparado com o schema básico de contratos para vincular aos projetos."
          action={
            clients.length > 0 && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90"
              >
                Criar primeiro contrato
              </button>
            )
          }
        />
      ) : (
        <div className="border border-[var(--border)] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--muted)]/60 border-b border-[var(--border)] text-left text-xs text-[var(--muted-foreground)]">
              <tr>
                <th className="py-3 px-4 font-medium">Cliente</th>
                <th className="py-3 px-4 font-medium">Valor</th>
                <th className="py-3 px-4 font-medium">Data do Contrato</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-center">Projetos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {contracts.map((contract) => (
                <tr key={contract.id} className="hover:bg-[var(--muted)]/30">
                  <td className="py-3 px-4 font-medium">
                    {contract.client?.nome ?? "—"}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs">
                    {formatCurrency(contract.valor)}
                  </td>
                  <td className="py-3 px-4 text-xs text-[var(--muted-foreground)]">
                    {formatDate(contract.dataContrato)}
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={contract.status === "ATIVO" ? "success" : "muted"}>
                      {CONTRACT_STATUS_LABELS[contract.status as ContractStatus] ?? contract.status}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <Badge variant="default">{contract._count?.projects ?? 0}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h2 className="text-base font-semibold">Novo Contrato</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--muted)]"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="contract-client" className="text-xs font-medium">
                  Cliente *
                </label>
                <select
                  id="contract-client"
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                >
                  <option value="">Selecione um cliente...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="contract-valor" className="text-xs font-medium">
                    Valor (R$) *
                  </label>
                  <input
                    id="contract-valor"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    placeholder="5000.00"
                    className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contract-data" className="text-xs font-medium">
                    Data *
                  </label>
                  <input
                    id="contract-data"
                    type="date"
                    required
                    value={dataContrato}
                    onChange={(e) => setDataContrato(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="contract-status" className="text-xs font-medium">
                  Status
                </label>
                <select
                  id="contract-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                >
                  {CONTRACT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {CONTRACT_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? "Salvando..." : "Criar contrato"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
