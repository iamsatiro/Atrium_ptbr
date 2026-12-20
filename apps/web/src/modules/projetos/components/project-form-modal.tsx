"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  PROJECT_CLIENT_STATUSES,
  PROJECT_CLIENT_STATUS_LABELS,
  PROJECT_INTERNAL_STATUSES,
  PROJECT_INTERNAL_STATUS_LABELS,
  SERVICOS_DISPONIVEIS,
  TEMPLATE_TYPES,
  TEMPLATE_TYPE_LABELS,
  type TemplateTypeValue,
} from "@atrium/shared";
import { formatCurrency, useToast } from "@/core";
import { listClients, type Client } from "@/modules/crm";
import { listContracts, type Contract } from "@/modules/financeiro";
import { createProject } from "../api";
import type { Project } from "../types";

interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (project: Project) => void;
}

export function ProjectFormModal({
  open,
  onClose,
  onCreated,
}: ProjectFormModalProps) {
  const toast = useToast();

  const [clients, setClients] = useState<Client[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState("");
  const [clientId, setClientId] = useState("");
  const [contractId, setContractId] = useState("");
  const [templateType, setTemplateType] = useState<TemplateTypeValue>("COMPLETO");
  const [internalStatus, setInternalStatus] = useState("EM_ELABORACAO");
  const [clientStatus, setClientStatus] = useState("EM_ANDAMENTO");
  const [processoAnterior, setProcessoAnterior] = useState("");
  const [classificacao, setClassificacao] = useState("");
  const [lotacao, setLotacao] = useState("");
  const [pavimentos, setPavimentos] = useState("");
  const [altura, setAltura] = useState("");
  const [area, setArea] = useState("");
  const [cargaIncendio, setCargaIncendio] = useState("");
  const [servicosSelecionados, setServicosSelecionados] = useState<string[]>(["PSCIP"]);

  useEffect(() => {
    if (!open) return;
    setTitulo("");
    setClientId("");
    setContractId("");
    setTemplateType("COMPLETO");
    setInternalStatus("EM_ELABORACAO");
    setClientStatus("EM_ANDAMENTO");
    setProcessoAnterior("");
    setClassificacao("");
    setLotacao("");
    setPavimentos("");
    setAltura("");
    setArea("");
    setCargaIncendio("");
    setServicosSelecionados(["PSCIP"]);

    Promise.all([listClients(), listContracts()])
      .then(([cli, ctr]) => {
        setClients(cli);
        setContracts(ctr);
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Erro ao carregar clientes/contratos");
      });
  }, [open, toast]);

  const availableContracts = useMemo(
    () => (clientId ? contracts.filter((c) => c.clientId === clientId) : contracts),
    [contracts, clientId],
  );

  if (!open) return null;

  const toggleServico = (servico: string) => {
    setServicosSelecionados((prev) =>
      prev.includes(servico) ? prev.filter((s) => s !== servico) : [...prev, servico],
    );
  };

  const toOptionalNumber = (value: string): number | null => {
    if (!value.trim()) return null;
    const n = Number(value.replace(",", "."));
    return Number.isNaN(n) ? null : n;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) {
      toast.error("Informe o título do projeto.");
      return;
    }
    if (!clientId) {
      toast.error("Selecione um cliente.");
      return;
    }
    setSaving(true);
    try {
      const created = await createProject({
        titulo: titulo.trim(),
        clientId,
        contractId: contractId || null,
        templateType,
        internalStatus,
        clientStatus,
        processoAnterior: processoAnterior.trim() || null,
        classificacao: classificacao.trim() || null,
        lotacao: toOptionalNumber(lotacao),
        pavimentos: toOptionalNumber(pavimentos),
        altura: toOptionalNumber(altura),
        area: toOptionalNumber(area),
        cargaIncendio: toOptionalNumber(cargaIncendio),
        servicosSelecionados,
      });
      toast.success("Projeto criado com checklist inicial!");
      onCreated(created);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao criar projeto");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] sticky top-0 bg-[var(--background)] z-10">
          <h2 className="text-base font-semibold">Novo Projeto PSCIP</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[var(--muted)]"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="proj-titulo" className="text-xs font-medium">
              Título do Projeto *
            </label>
            <input
              id="proj-titulo"
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex: Edifício Comercial Matriz — PSCIP"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="proj-client" className="text-xs font-medium">
                Cliente (CRM) *
              </label>
              <select
                id="proj-client"
                required
                value={clientId}
                onChange={(e) => {
                  setClientId(e.target.value);
                  setContractId("");
                }}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              >
                <option value="">Selecione um cliente...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
              {clients.length === 0 && (
                <p className="text-[11px] text-amber-600">
                  Cadastre um cliente em CRM antes de criar o projeto.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-contract" className="text-xs font-medium">
                Contrato (opcional)
              </label>
              <select
                id="proj-contract"
                value={contractId}
                onChange={(e) => setContractId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              >
                <option value="">Sem vínculo de contrato</option>
                {availableContracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {formatCurrency(c.valor)} · {c.status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="proj-template" className="text-xs font-medium">
                Tipo de Template
              </label>
              <select
                id="proj-template"
                value={templateType}
                onChange={(e) => setTemplateType(e.target.value as TemplateTypeValue)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              >
                {TEMPLATE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TEMPLATE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-internal" className="text-xs font-medium">
                Status Interno
              </label>
              <select
                id="proj-internal"
                value={internalStatus}
                onChange={(e) => setInternalStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              >
                {PROJECT_INTERNAL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {PROJECT_INTERNAL_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-client-status" className="text-xs font-medium">
                Status para Cliente
              </label>
              <select
                id="proj-client-status"
                value={clientStatus}
                onChange={(e) => setClientStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              >
                {PROJECT_CLIENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {PROJECT_CLIENT_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border)] space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              Parâmetros Técnicos
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="proj-processo" className="text-xs font-medium">
                  Processo Anterior
                </label>
                <input
                  id="proj-processo"
                  type="text"
                  value={processoAnterior}
                  onChange={(e) => setProcessoAnterior(e.target.value)}
                  placeholder="Ex: 2024/00123-CBMSE"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="proj-classificacao" className="text-xs font-medium">
                  Classificação (Grupo/Divisão)
                </label>
                <input
                  id="proj-classificacao"
                  type="text"
                  value={classificacao}
                  onChange={(e) => setClassificacao(e.target.value)}
                  placeholder="Ex: C-2 / Comercial"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="space-y-1">
                <label htmlFor="proj-lotacao" className="text-xs font-medium">
                  Lotação
                </label>
                <input
                  id="proj-lotacao"
                  type="number"
                  min="0"
                  value={lotacao}
                  onChange={(e) => setLotacao(e.target.value)}
                  placeholder="150"
                  className="w-full px-2.5 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="proj-pavimentos" className="text-xs font-medium">
                  Pavimentos
                </label>
                <input
                  id="proj-pavimentos"
                  type="number"
                  min="0"
                  value={pavimentos}
                  onChange={(e) => setPavimentos(e.target.value)}
                  placeholder="3"
                  className="w-full px-2.5 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="proj-altura" className="text-xs font-medium">
                  Altura (m)
                </label>
                <input
                  id="proj-altura"
                  type="number"
                  step="0.01"
                  min="0"
                  value={altura}
                  onChange={(e) => setAltura(e.target.value)}
                  placeholder="9.5"
                  className="w-full px-2.5 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="proj-area" className="text-xs font-medium">
                  Área (m²)
                </label>
                <input
                  id="proj-area"
                  type="number"
                  step="0.01"
                  min="0"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="750"
                  className="w-full px-2.5 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-1 col-span-2 sm:col-span-1">
                <label htmlFor="proj-carga" className="text-xs font-medium">
                  Carga (MJ/m²)
                </label>
                <input
                  id="proj-carga"
                  type="number"
                  step="0.01"
                  min="0"
                  value={cargaIncendio}
                  onChange={(e) => setCargaIncendio(e.target.value)}
                  placeholder="300"
                  className="w-full px-2.5 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border)] space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              Serviços Selecionados
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SERVICOS_DISPONIVEIS.map((servico) => (
                <label
                  key={servico}
                  className="flex items-center gap-2 text-xs px-2.5 py-1.5 border border-[var(--border)] rounded-lg cursor-pointer hover:bg-[var(--muted)]/60"
                >
                  <input
                    type="checkbox"
                    checked={servicosSelecionados.includes(servico)}
                    onChange={() => toggleServico(servico)}
                    className="accent-[var(--primary)]"
                  />
                  <span className="truncate">{servico}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Criando..." : "Criar Projeto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
