"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  PROJECT_CLIENT_STATUSES,
  PROJECT_CLIENT_STATUS_LABELS,
  PROJECT_INTERNAL_STATUSES,
  PROJECT_INTERNAL_STATUS_LABELS,
  TEMPLATE_TYPES,
  TEMPLATE_TYPE_LABELS,
  type TemplateTypeValue,
} from "@atrium/shared";
import { useToast } from "@/core";
import {
  listProjectServices,
  listProjectTags,
  listProjectTypes,
  type ProjectServiceItem,
  type ProjectTag,
  type ProjectType,
} from "@/modules/cadastros";
import { listClients, type Client } from "@/modules/crm";
import { createProject, listProjectTeamMembers } from "../api";
import type { Project, ProjectTeamMember } from "../types";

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
  const [projectTypes, setProjectTypes] = useState<ProjectType[]>([]);
  const [tags, setTags] = useState<ProjectTag[]>([]);
  const [availableServices, setAvailableServices] = useState<ProjectServiceItem[]>([]);
  const [teamMembers, setTeamMembers] = useState<ProjectTeamMember[]>([]);
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState("");
  const [clientId, setClientId] = useState("");
  const [projectTypeId, setProjectTypeId] = useState("");
  const [responsibleUserId, setResponsibleUserId] = useState("");
  const [templateType, setTemplateType] = useState<TemplateTypeValue>("COMPLETO");
  const [internalStatus, setInternalStatus] = useState("EM_ELABORACAO");
  const [clientStatus, setClientStatus] = useState("EM_ANDAMENTO");
  const [numeroProcessoAtual, setNumeroProcessoAtual] = useState("");
  const [processoAnterior, setProcessoAnterior] = useState("");
  const [classificacao, setClassificacao] = useState("");
  const [lotacao, setLotacao] = useState("");
  const [pavimentos, setPavimentos] = useState("");
  const [altura, setAltura] = useState("");
  const [area, setArea] = useState("");
  const [cargaIncendio, setCargaIncendio] = useState("");
  const [valorDae, setValorDae] = useState("");
  const [riscosEspeciais, setRiscosEspeciais] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [sameAddressAsClient, setSameAddressAsClient] = useState(true);
  const [edificacaoCep, setEdificacaoCep] = useState("");
  const [edificacaoLogradouro, setEdificacaoLogradouro] = useState("");
  const [edificacaoNumero, setEdificacaoNumero] = useState("");
  const [edificacaoComplemento, setEdificacaoComplemento] = useState("");
  const [edificacaoBairro, setEdificacaoBairro] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setTitulo("");
    setClientId("");
    setProjectTypeId("");
    setResponsibleUserId("");
    setTemplateType("COMPLETO");
    setInternalStatus("EM_ELABORACAO");
    setClientStatus("EM_ANDAMENTO");
    setNumeroProcessoAtual("");
    setProcessoAnterior("");
    setClassificacao("");
    setLotacao("");
    setPavimentos("");
    setAltura("");
    setArea("");
    setCargaIncendio("");
    setValorDae("");
    setRiscosEspeciais("");
    setObservacoes("");
    setSameAddressAsClient(true);
    setEdificacaoCep("");
    setEdificacaoLogradouro("");
    setEdificacaoNumero("");
    setEdificacaoComplemento("");
    setEdificacaoBairro("");
    setSelectedTagIds([]);
    setSelectedServiceIds([]);

    Promise.all([
      listClients(),
      listProjectTypes(true),
      listProjectTags(true),
      listProjectServices(true),
      listProjectTeamMembers(),
    ])
      .then(([cli, types, tagList, svcList, members]) => {
        setClients(cli);
        setProjectTypes(types);
        setTags(tagList);
        setAvailableServices(svcList);
        setTeamMembers(members);
        const pscip = svcList.find((s) => s.name.toUpperCase() === "PSCIP");
        if (pscip) setSelectedServiceIds([pscip.id]);
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Erro ao carregar dados auxiliares");
      });
  }, [open, toast]);

  if (!open) return null;

  const toggleTag = (id: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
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
        projectTypeId: projectTypeId || null,
        responsibleUserId: responsibleUserId || null,
        templateType,
        internalStatus,
        clientStatus,
        numeroProcessoAtual: numeroProcessoAtual.trim() || null,
        processoAnterior: processoAnterior.trim() || null,
        classificacao: classificacao.trim() || null,
        lotacao: toOptionalNumber(lotacao),
        pavimentos: toOptionalNumber(pavimentos),
        altura: toOptionalNumber(altura),
        area: toOptionalNumber(area),
        cargaIncendio: toOptionalNumber(cargaIncendio),
        valorDae: toOptionalNumber(valorDae),
        riscosEspeciais: riscosEspeciais.trim() || null,
        observacoes: observacoes.trim() || null,
        sameAddressAsClient,
        edificacaoCep: sameAddressAsClient ? null : edificacaoCep.trim() || null,
        edificacaoLogradouro: sameAddressAsClient ? null : edificacaoLogradouro.trim() || null,
        edificacaoNumero: sameAddressAsClient ? null : edificacaoNumero.trim() || null,
        edificacaoComplemento: sameAddressAsClient ? null : edificacaoComplemento.trim() || null,
        edificacaoBairro: sameAddressAsClient ? null : edificacaoBairro.trim() || null,
        tagIds: selectedTagIds,
        serviceIds: selectedServiceIds,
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
      <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="proj-client" className="text-xs font-medium">
                Cliente (CRM) *
              </label>
              <select
                id="proj-client"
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
              {clients.length === 0 && (
                <p className="text-[11px] text-amber-600">
                  Cadastre um cliente em CRM antes de criar o projeto.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-type" className="text-xs font-medium">
                Tipo de Projeto
              </label>
              <select
                id="proj-type"
                value={projectTypeId}
                onChange={(e) => setProjectTypeId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              >
                <option value="">Não definido</option>
                {projectTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-responsible" className="text-xs font-medium">
                Responsável
              </label>
              <select
                id="proj-responsible"
                value={responsibleUserId}
                onChange={(e) => setResponsibleUserId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              >
                <option value="">Sem responsável</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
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
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={sameAddressAsClient}
                onChange={(e) => setSameAddressAsClient(e.target.checked)}
                className="accent-[var(--primary)]"
              />
              Endereço da edificação igual ao do cliente?
            </label>

            {!sameAddressAsClient && (
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-3 p-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/20">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-medium">CEP</label>
                  <input
                    type="text"
                    value={edificacaoCep}
                    onChange={(e) => setEdificacaoCep(e.target.value)}
                    placeholder="49000-000"
                    className="w-full px-2.5 py-1.5 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  />
                </div>
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-xs font-medium">Logradouro</label>
                  <input
                    type="text"
                    value={edificacaoLogradouro}
                    onChange={(e) => setEdificacaoLogradouro(e.target.value)}
                    placeholder="Rua, Avenida..."
                    className="w-full px-2.5 py-1.5 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  />
                </div>
                <div className="sm:col-span-1 space-y-1">
                  <label className="text-xs font-medium">Número</label>
                  <input
                    type="text"
                    value={edificacaoNumero}
                    onChange={(e) => setEdificacaoNumero(e.target.value)}
                    placeholder="100"
                    className="w-full px-2.5 py-1.5 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-medium">Complemento</label>
                  <input
                    type="text"
                    value={edificacaoComplemento}
                    onChange={(e) => setEdificacaoComplemento(e.target.value)}
                    placeholder="Bloco, Sala..."
                    className="w-full px-2.5 py-1.5 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  />
                </div>
                <div className="sm:col-span-3 space-y-1">
                  <label className="text-xs font-medium">Bairro</label>
                  <input
                    type="text"
                    value={edificacaoBairro}
                    onChange={(e) => setEdificacaoBairro(e.target.value)}
                    placeholder="Centro"
                    className="w-full px-2.5 py-1.5 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[var(--border)] space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              Parâmetros Técnicos & DAE
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="proj-proc-atual" className="text-xs font-medium">
                  Nº do Processo Atual
                </label>
                <input
                  id="proj-proc-atual"
                  type="text"
                  value={numeroProcessoAtual}
                  onChange={(e) => setNumeroProcessoAtual(e.target.value)}
                  placeholder="Ex: 2026/00123-CBMSE"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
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
                <label htmlFor="proj-dae" className="text-xs font-medium">
                  Valor do DAE (R$)
                </label>
                <input
                  id="proj-dae"
                  type="number"
                  step="0.01"
                  min="0"
                  value={valorDae}
                  onChange={(e) => setValorDae(e.target.value)}
                  placeholder="0,00"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <div className="space-y-1.5">
                <label htmlFor="proj-riscos" className="text-xs font-medium">
                  Riscos Especiais
                </label>
                <input
                  id="proj-riscos"
                  type="text"
                  value={riscosEspeciais}
                  onChange={(e) => setRiscosEspeciais(e.target.value)}
                  placeholder="Ex: Central de GLP, inflamáveis..."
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

            <div className="space-y-1.5">
              <label htmlFor="proj-obs" className="text-xs font-medium">
                Observações do Projeto
              </label>
              <textarea
                id="proj-obs"
                rows={2}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Anotações gerais sobre o projeto..."
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
            </div>
          </div>

          {tags.length > 0 && (
            <div className="pt-2 border-t border-[var(--border)] space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                TAGs
              </h3>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => {
                  const selected = selectedTagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border transition-colors ${
                        selected
                          ? "border-[var(--primary)] bg-[var(--primary)]/10 font-medium"
                          : "border-[var(--border)] hover:bg-[var(--muted)]/60"
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: tag.color }}
                      />
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-[var(--border)] space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              Serviços Selecionados
            </h3>
            {availableServices.length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                Nenhum serviço ativo cadastrado em Cadastros.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {availableServices.map((servico) => (
                  <label
                    key={servico.id}
                    className="flex items-center gap-2 text-xs px-2.5 py-1.5 border border-[var(--border)] rounded-lg cursor-pointer hover:bg-[var(--muted)]/60"
                  >
                    <input
                      type="checkbox"
                      checked={selectedServiceIds.includes(servico.id)}
                      onChange={() => toggleService(servico.id)}
                      className="accent-[var(--primary)]"
                    />
                    <span className="truncate">{servico.name}</span>
                  </label>
                ))}
              </div>
            )}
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
