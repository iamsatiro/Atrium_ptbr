"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import {
  PROJECT_CLIENT_STATUSES,
  PROJECT_CLIENT_STATUS_LABELS,
  PROJECT_INTERNAL_STATUSES,
  PROJECT_INTERNAL_STATUS_LABELS,
  SERVICOS_DISPONIVEIS,
  TEMPLATE_TYPES,
  TEMPLATE_TYPE_LABELS,
  type DatasCBMSE,
  type TemplateTypeValue,
} from "@atrium/shared";
import { useToast } from "@/core";
import { updateProject } from "../api";
import type { Project } from "../types";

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

  const [titulo, setTitulo] = useState(project.titulo);
  const [templateType, setTemplateType] = useState<TemplateTypeValue>(project.templateType);
  const [internalStatus, setInternalStatus] = useState(project.internalStatus);
  const [clientStatus, setClientStatus] = useState(project.clientStatus);
  const [processoAnterior, setProcessoAnterior] = useState(project.processoAnterior ?? "");
  const [classificacao, setClassificacao] = useState(project.classificacao ?? "");
  const [lotacao, setLotacao] = useState(project.lotacao?.toString() ?? "");
  const [pavimentos, setPavimentos] = useState(project.pavimentos?.toString() ?? "");
  const [altura, setAltura] = useState(project.altura?.toString() ?? "");
  const [area, setArea] = useState(project.area?.toString() ?? "");
  const [cargaIncendio, setCargaIncendio] = useState(project.cargaIncendio?.toString() ?? "");
  const [servicos, setServicos] = useState<string[]>(
    Array.isArray(project.servicosSelecionados) ? project.servicosSelecionados : [],
  );
  const [datas, setDatas] = useState<DatasCBMSE>(project.datasCBMSE ?? {});

  useEffect(() => {
    setTitulo(project.titulo);
    setTemplateType(project.templateType);
    setInternalStatus(project.internalStatus);
    setClientStatus(project.clientStatus);
    setProcessoAnterior(project.processoAnterior ?? "");
    setClassificacao(project.classificacao ?? "");
    setLotacao(project.lotacao?.toString() ?? "");
    setPavimentos(project.pavimentos?.toString() ?? "");
    setAltura(project.altura?.toString() ?? "");
    setArea(project.area?.toString() ?? "");
    setCargaIncendio(project.cargaIncendio?.toString() ?? "");
    setServicos(Array.isArray(project.servicosSelecionados) ? project.servicosSelecionados : []);
    setDatas(project.datasCBMSE ?? {});
  }, [project]);

  const toOptionalNumber = (value: string): number | null => {
    if (!value.trim()) return null;
    const n = Number(value.replace(",", "."));
    return Number.isNaN(n) ? null : n;
  };

  const toggleServico = (servico: string) => {
    setServicos((prev) =>
      prev.includes(servico) ? prev.filter((s) => s !== servico) : [...prev, servico],
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateProject(project.id, {
        titulo: titulo.trim() || project.titulo,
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
        servicosSelecionados: servicos,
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
      </section>

      <section className="border border-[var(--border)] rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold">Serviços Selecionados</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {SERVICOS_DISPONIVEIS.map((servico) => (
            <label
              key={servico}
              className="flex items-center gap-2 text-xs px-3 py-2 border border-[var(--border)] rounded-lg cursor-pointer hover:bg-[var(--muted)]/50"
            >
              <input
                type="checkbox"
                checked={servicos.includes(servico)}
                onChange={() => toggleServico(servico)}
                className="accent-[var(--primary)]"
              />
              <span>{servico}</span>
            </label>
          ))}
        </div>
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
