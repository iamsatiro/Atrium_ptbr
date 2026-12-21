"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import {
  DAE_STATUSES,
  DAE_STATUS_LABELS,
  PROJECT_CLIENT_STATUSES,
  PROJECT_CLIENT_STATUS_LABELS,
  PROJECT_INTERNAL_STATUSES,
  PROJECT_INTERNAL_STATUS_LABELS,
  TEMPLATE_TYPES,
  TEMPLATE_TYPE_LABELS,
  type DaeStatusValue,
  type DatasCBMSE,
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
import { listProjectTeamMembers, updateProject } from "../api";
import type { Project, ProjectTeamMember } from "../types";

const CBMSE_FIELDS: { key: keyof DatasCBMSE; label: string }[] = [
  { key: "dataProtocolo", label: "Data do Protocolo" },
  { key: "dataAnalise", label: "Início da Análise" },
  { key: "dataExigencia", label: "Data da Exigência" },
  { key: "dataReanalise", label: "Data da Reanálise" },
  { key: "dataAprovacao", label: "Data da Aprovação" },
  { key: "dataVistoria", label: "Data da Vistoria" },
  { key: "dataEmissaoAVCB", label: "Emissão AVCB / CLCB" },
  { key: "validadeAVCB", label: "Validade AVCB / CLCB" },
];

export function ProjectTechnicalTab({
  project,
  onUpdated,
}: {
  project: Project;
  onUpdated: (project: Project) => void;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const [projectTypes, setProjectTypes] = useState<ProjectType[]>([]);
  const [tags, setTags] = useState<ProjectTag[]>([]);
  const [availableServices, setAvailableServices] = useState<ProjectServiceItem[]>([]);
  const [teamMembers, setTeamMembers] = useState<ProjectTeamMember[]>([]);

  const [titulo, setTitulo] = useState(project.titulo);
  const [projectTypeId, setProjectTypeId] = useState(project.projectTypeId ?? "");
  const [responsibleUserId, setResponsibleUserId] = useState(project.responsibleUserId ?? "");
  const [templateType, setTemplateType] = useState<TemplateTypeValue>(project.templateType);
  const [internalStatus, setInternalStatus] = useState(project.internalStatus);
  const [clientStatus, setClientStatus] = useState(project.clientStatus);
  const [numeroProcessoAtual, setNumeroProcessoAtual] = useState(
    project.numeroProcessoAtual ?? "",
  );
  const [processoAnterior, setProcessoAnterior] = useState(project.processoAnterior ?? "");
  const [classificacao, setClassificacao] = useState(project.classificacao ?? "");
  const [subclassificacao, setSubclassificacao] = useState(project.subclassificacao ?? "");
  const [lotacao, setLotacao] = useState(project.lotacao?.toString() ?? "");
  const [pavimentos, setPavimentos] = useState(project.pavimentos?.toString() ?? "");
  const [altura, setAltura] = useState(project.altura?.toString() ?? "");
  const [area, setArea] = useState(project.area?.toString() ?? "");
  const [areaConstruida, setAreaConstruida] = useState(project.areaConstruida?.toString() ?? "");
  const [areaAnalise, setAreaAnalise] = useState(project.areaAnalise?.toString() ?? "");
  const [cargaIncendio, setCargaIncendio] = useState(project.cargaIncendio?.toString() ?? "");
  const [valorDae, setValorDae] = useState(project.valorDae?.toString() ?? "");
  const [daeVencimento, setDaeVencimento] = useState(
    project.daeVencimento ? project.daeVencimento.slice(0, 10) : "",
  );
  const [daeStatus, setDaeStatus] = useState<DaeStatusValue>(project.daeStatus ?? "PENDENTE");
  const [riscosEspeciais, setRiscosEspeciais] = useState(project.riscosEspeciais ?? "");
  const [observacoes, setObservacoes] = useState(project.observacoes ?? "");
  const [sameAddressAsClient, setSameAddressAsClient] = useState(
    project.sameAddressAsClient ?? true,
  );
  const [edificacaoCep, setEdificacaoCep] = useState(project.edificacaoCep ?? "");
  const [edificacaoLogradouro, setEdificacaoLogradouro] = useState(
    project.edificacaoLogradouro ?? "",
  );
  const [edificacaoNumero, setEdificacaoNumero] = useState(project.edificacaoNumero ?? "");
  const [edificacaoComplemento, setEdificacaoComplemento] = useState(
    project.edificacaoComplemento ?? "",
  );
  const [edificacaoBairro, setEdificacaoBairro] = useState(project.edificacaoBairro ?? "");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(
    (project.tags ?? []).map((t) => t.id),
  );
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(
    (project.services ?? []).map((s) => s.id),
  );
  const [datas, setDatas] = useState<DatasCBMSE>(project.datasCBMSE ?? {});

  useEffect(() => {
    Promise.all([
      listProjectTypes(true),
      listProjectTags(true),
      listProjectServices(true),
      listProjectTeamMembers(),
    ])
      .then(([types, tagList, svcList, members]) => {
        setProjectTypes(types);
        setTags(tagList);
        setAvailableServices(svcList);
        setTeamMembers(members);
      })
      .catch(() => {
        // silent fallback
      });
  }, []);

  useEffect(() => {
    setTitulo(project.titulo);
    setProjectTypeId(project.projectTypeId ?? "");
    setResponsibleUserId(project.responsibleUserId ?? "");
    setTemplateType(project.templateType);
    setInternalStatus(project.internalStatus);
    setClientStatus(project.clientStatus);
    setNumeroProcessoAtual(project.numeroProcessoAtual ?? "");
    setProcessoAnterior(project.processoAnterior ?? "");
    setClassificacao(project.classificacao ?? "");
    setSubclassificacao(project.subclassificacao ?? "");
    setLotacao(project.lotacao?.toString() ?? "");
    setPavimentos(project.pavimentos?.toString() ?? "");
    setAltura(project.altura?.toString() ?? "");
    setArea(project.area?.toString() ?? "");
    setAreaConstruida(project.areaConstruida?.toString() ?? "");
    setAreaAnalise(project.areaAnalise?.toString() ?? "");
    setCargaIncendio(project.cargaIncendio?.toString() ?? "");
    setValorDae(project.valorDae?.toString() ?? "");
    setDaeVencimento(project.daeVencimento ? project.daeVencimento.slice(0, 10) : "");
    setDaeStatus(project.daeStatus ?? "PENDENTE");
    setRiscosEspeciais(project.riscosEspeciais ?? "");
    setObservacoes(project.observacoes ?? "");
    setSameAddressAsClient(project.sameAddressAsClient ?? true);
    setEdificacaoCep(project.edificacaoCep ?? "");
    setEdificacaoLogradouro(project.edificacaoLogradouro ?? "");
    setEdificacaoNumero(project.edificacaoNumero ?? "");
    setEdificacaoComplemento(project.edificacaoComplemento ?? "");
    setEdificacaoBairro(project.edificacaoBairro ?? "");
    setSelectedTagIds((project.tags ?? []).map((t) => t.id));
    setSelectedServiceIds((project.services ?? []).map((s) => s.id));
    setDatas(project.datasCBMSE ?? {});
  }, [project]);

  const toOptionalNumber = (value: string): number | null => {
    if (!value.trim()) return null;
    const n = Number(value.replace(",", "."));
    return Number.isNaN(n) ? null : n;
  };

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateProject(project.id, {
        titulo: titulo.trim() || project.titulo,
        projectTypeId: projectTypeId || null,
        responsibleUserId: responsibleUserId || null,
        templateType,
        internalStatus,
        clientStatus,
        numeroProcessoAtual: numeroProcessoAtual.trim() || null,
        processoAnterior: processoAnterior.trim() || null,
        classificacao: classificacao.trim() || null,
        subclassificacao: subclassificacao.trim() || null,
        lotacao: toOptionalNumber(lotacao),
        pavimentos: toOptionalNumber(pavimentos),
        altura: toOptionalNumber(altura),
        area: toOptionalNumber(area),
        areaConstruida: toOptionalNumber(areaConstruida),
        areaAnalise: toOptionalNumber(areaAnalise),
        cargaIncendio: toOptionalNumber(cargaIncendio),
        valorDae: toOptionalNumber(valorDae),
        daeVencimento: daeVencimento || null,
        daeStatus,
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
        datasCBMSE: datas,
      });
      onUpdated(updated);
      toast.success("Dados do projeto atualizados!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar alterações");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <section className="border border-[var(--border)] rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold">Identificação e Status</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2 lg:col-span-4 space-y-1.5">
            <label className="text-xs font-medium">Título do Projeto</label>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Tipo de Projeto</label>
            <select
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
            <label className="text-xs font-medium">Responsável</label>
            <select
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
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Template</label>
            <select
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
            <label className="text-xs font-medium">Valor do DAE (R$)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={valorDae}
              onChange={(e) => setValorDae(e.target.value)}
              placeholder="0,00"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Status Interno</label>
            <select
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
            <label className="text-xs font-medium">Status do Cliente</label>
            <select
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
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Nº do Processo Atual</label>
            <input
              type="text"
              value={numeroProcessoAtual}
              onChange={(e) => setNumeroProcessoAtual(e.target.value)}
              placeholder="Nº processo atual"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Processo Anterior</label>
            <input
              type="text"
              value={processoAnterior}
              onChange={(e) => setProcessoAnterior(e.target.value)}
              placeholder="Nº processo anterior"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
        </div>

        {tags.length > 0 && (
          <div className="pt-2 space-y-2">
            <label className="text-xs font-medium block">TAGs</label>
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
      </section>

      <section className="border border-[var(--border)] rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold">Endereço da Edificação</h2>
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
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium">CEP</label>
              <input
                type="text"
                value={edificacaoCep}
                onChange={(e) => setEdificacaoCep(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
            </div>
            <div className="sm:col-span-4 space-y-1.5">
              <label className="text-xs font-medium">Logradouro</label>
              <input
                type="text"
                value={edificacaoLogradouro}
                onChange={(e) => setEdificacaoLogradouro(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
            </div>
            <div className="sm:col-span-1 space-y-1.5">
              <label className="text-xs font-medium">Número</label>
              <input
                type="text"
                value={edificacaoNumero}
                onChange={(e) => setEdificacaoNumero(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium">Complemento</label>
              <input
                type="text"
                value={edificacaoComplemento}
                onChange={(e) => setEdificacaoComplemento(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
            </div>
            <div className="sm:col-span-3 space-y-1.5">
              <label className="text-xs font-medium">Bairro</label>
              <input
                type="text"
                value={edificacaoBairro}
                onChange={(e) => setEdificacaoBairro(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
            </div>
          </div>
        )}
      </section>

      <section className="border border-[var(--border)] rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold">Parâmetros Técnicos da Edificação</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1 space-y-1.5">
            <label className="text-xs font-medium">Classificação</label>
            <input
              type="text"
              value={classificacao}
              onChange={(e) => setClassificacao(e.target.value)}
              placeholder="Ex: C-2"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Lotação</label>
            <input
              type="number"
              min="0"
              value={lotacao}
              onChange={(e) => setLotacao(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Pavimentos</label>
            <input
              type="number"
              min="0"
              value={pavimentos}
              onChange={(e) => setPavimentos(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Altura (m)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={altura}
              onChange={(e) => setAltura(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Área (m²)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Carga Incêndio (MJ/m²)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={cargaIncendio}
              onChange={(e) => setCargaIncendio(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Subclassificação</label>
            <input
              type="text"
              value={subclassificacao}
              onChange={(e) => setSubclassificacao(e.target.value)}
              placeholder="Ex: C-2.1"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Área Construída (m²)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={areaConstruida}
              onChange={(e) => setAreaConstruida(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Área de Análise (m²)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={areaAnalise}
              onChange={(e) => setAreaAnalise(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Valor DAE (R$)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={valorDae}
              onChange={(e) => setValorDae(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Vencimento DAE</label>
            <input
              type="date"
              value={daeVencimento}
              onChange={(e) => setDaeVencimento(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Status DAE</label>
            <select
              value={daeStatus}
              onChange={(e) => setDaeStatus(e.target.value as DaeStatusValue)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            >
              {DAE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {DAE_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Riscos Especiais</label>
            <input
              type="text"
              value={riscosEspeciais}
              onChange={(e) => setRiscosEspeciais(e.target.value)}
              placeholder="Ex: Central de GLP, inflamáveis..."
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Observações do Projeto</label>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Anotações gerais..."
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
        </div>
      </section>

      <section className="border border-[var(--border)] rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold">Serviços Selecionados</h2>
        {availableServices.length === 0 ? (
          <p className="text-xs text-[var(--muted-foreground)]">
            Nenhum serviço ativo cadastrado em Cadastros.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {availableServices.map((servico) => (
              <label
                key={servico.id}
                className="flex items-center gap-2 text-xs px-3 py-2 border border-[var(--border)] rounded-lg cursor-pointer hover:bg-[var(--muted)]/50"
              >
                <input
                  type="checkbox"
                  checked={selectedServiceIds.includes(servico.id)}
                  onChange={() => toggleService(servico.id)}
                  className="accent-[var(--primary)]"
                />
                <span>{servico.name}</span>
              </label>
            ))}
          </div>
        )}
      </section>

      <section className="border border-[var(--border)] rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold">Datas e Tramitação CBMSE</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CBMSE_FIELDS.map(({ key, label }) => (
            <div key={key} className="space-y-1.5">
              <label className="text-xs font-medium">{label}</label>
              <input
                type="date"
                value={datas[key] ?? ""}
                onChange={(e) =>
                  setDatas((prev) => ({
                    ...prev,
                    [key]: e.target.value || null,
                  }))
                }
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
              />
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50"
        >
          <Save size={16} />
          {saving ? "Salvando..." : "Salvar Alterações"}
        </button>
      </div>
    </form>
  );
}
