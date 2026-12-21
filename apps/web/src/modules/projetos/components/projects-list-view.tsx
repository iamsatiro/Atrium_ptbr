"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckSquare, FileText, Flame, Plus, Search, Upload } from "lucide-react";
import {
  PROJECT_INTERNAL_STATUSES,
  PROJECT_INTERNAL_STATUS_LABELS,
  TEMPLATE_TYPES,
  TEMPLATE_TYPE_LABELS,
  type ProjectInternalStatus,
  type TemplateTypeValue,
} from "@atrium/shared";
import {
  Badge,
  CardGridSkeleton,
  EmptyState,
  formatNumber,
  useToast,
} from "@/core";
import {
  listProjectTags,
  listProjectTypes,
  type ProjectTag,
  type ProjectType,
} from "@/modules/cadastros";
import { listProjects, listProjectTeamMembers } from "../api";
import type { ProjectSummary, ProjectTeamMember } from "../types";
import { ImportProjectsModal } from "./import-projects-modal";
import { ProjectFormModal } from "./project-form-modal";

function statusVariant(status: string): "default" | "success" | "warning" | "danger" | "info" | "muted" {
  switch (status) {
    case "APROVADO":
      return "success";
    case "EM_EXIGENCIA":
      return "danger";
    case "PROTOCOLADO_CBMSE":
      return "info";
    case "REVISAO_INTERNA":
      return "warning";
    case "ARQUIVADO":
      return "muted";
    default:
      return "default";
  }
}

export function ProjectsListView() {
  const router = useRouter();
  const toast = useToast();

  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [projectTypes, setProjectTypes] = useState<ProjectType[]>([]);
  const [tags, setTags] = useState<ProjectTag[]>([]);
  const [teamMembers, setTeamMembers] = useState<ProjectTeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [templateType, setTemplateType] = useState<TemplateTypeValue | "">("");
  const [internalStatus, setInternalStatus] = useState("");
  const [projectTypeId, setProjectTypeId] = useState("");
  const [responsibleUserId, setResponsibleUserId] = useState("");
  const [tagId, setTagId] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    Promise.all([
      listProjectTypes(true),
      listProjectTags(true),
      listProjectTeamMembers(),
    ])
      .then(([types, tagList, members]) => {
        setProjectTypes(types);
        setTags(tagList);
        setTeamMembers(members);
      })
      .catch(() => {
        // non-blocking
      });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listProjects({
        search,
        templateType,
        internalStatus,
        projectTypeId,
        responsibleUserId,
        tagId,
      });
      setProjects(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar projetos");
    } finally {
      setLoading(false);
    }
  }, [search, templateType, internalStatus, projectTypeId, responsibleUserId, tagId, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 200);
    return () => clearTimeout(timer);
  }, [load]);

  const activeCount = projects.filter((p) => p.internalStatus !== "ARQUIVADO").length;
  const approvedCount = projects.filter((p) => p.internalStatus === "APROVADO").length;
  const exigenciaCount = projects.filter((p) => p.internalStatus === "EM_EXIGENCIA").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projetos</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Módulo 1 ativo · Gestão técnica, checklists e documentos PSCIP / CBMSE.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 border border-[var(--border)] rounded-lg text-sm font-medium hover:bg-[var(--muted)] transition-colors"
          >
            <Upload size={16} />
            Importar em Lote (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus size={16} />
            Novo Projeto
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="border border-[var(--border)] rounded-xl p-4">
          <p className="text-xs text-[var(--muted-foreground)]">Total listados</p>
          <p className="text-2xl font-bold mt-1">{projects.length}</p>
        </div>
        <div className="border border-[var(--border)] rounded-xl p-4">
          <p className="text-xs text-[var(--muted-foreground)]">Ativos</p>
          <p className="text-2xl font-bold mt-1">{activeCount}</p>
        </div>
        <div className="border border-[var(--border)] rounded-xl p-4">
          <p className="text-xs text-[var(--muted-foreground)]">Aprovados</p>
          <p className="text-2xl font-bold mt-1 text-emerald-600">{approvedCount}</p>
        </div>
        <div className="border border-[var(--border)] rounded-xl p-4">
          <p className="text-xs text-[var(--muted-foreground)]">Em exigência</p>
          <p className="text-2xl font-bold mt-1 text-red-600">{exigenciaCount}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, cliente ou processo..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </div>
        <select
          value={projectTypeId}
          onChange={(e) => setProjectTypeId(e.target.value)}
          className="px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
        >
          <option value="">Todos os tipos</option>
          {projectTypes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          value={responsibleUserId}
          onChange={(e) => setResponsibleUserId(e.target.value)}
          className="px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
        >
          <option value="">Todos os responsáveis</option>
          {teamMembers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <select
          value={tagId}
          onChange={(e) => setTagId(e.target.value)}
          className="px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
        >
          <option value="">Todas as TAGs</option>
          {tags.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          value={templateType}
          onChange={(e) => setTemplateType(e.target.value as TemplateTypeValue | "")}
          className="px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
        >
          <option value="">Todos os templates</option>
          {TEMPLATE_TYPES.map((t) => (
            <option key={t} value={t}>
              {TEMPLATE_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <select
          value={internalStatus}
          onChange={(e) => setInternalStatus(e.target.value)}
          className="px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
        >
          <option value="">Todos os status</option>
          {PROJECT_INTERNAL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {PROJECT_INTERNAL_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="Nenhum projeto encontrado"
          description={
            search || templateType || internalStatus
              ? "Tente limpar os filtros de busca."
              : "Crie seu primeiro projeto PSCIP com checklist automático por template."
          }
          action={
            !search && !templateType && !internalStatus && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90"
              >
                Criar Projeto
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((project) => {
            const pct =
              project.checklistTotal > 0
                ? Math.round((project.checklistDone / project.checklistTotal) * 100)
                : 0;
            return (
              <Link
                key={project.id}
                href={`/dashboard/projetos/${project.id}`}
                className="group border border-[var(--border)] rounded-xl p-5 hover:border-[var(--primary)] transition-colors flex flex-col gap-4 bg-[var(--background)]"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm leading-snug group-hover:text-[var(--primary)] transition-colors line-clamp-2">
                      {project.titulo}
                    </h3>
                    <Badge variant="muted" className="shrink-0">
                      {TEMPLATE_TYPE_LABELS[project.templateType]}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)] truncate">
                    {project.client.nome}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Badge variant={statusVariant(project.internalStatus)}>
                      {PROJECT_INTERNAL_STATUS_LABELS[
                        project.internalStatus as ProjectInternalStatus
                      ] ?? project.internalStatus}
                    </Badge>
                    {project.area !== null && (
                      <Badge variant="muted">{formatNumber(project.area, "m²")}</Badge>
                    )}
                  </div>
                </div>

                <div className="mt-auto space-y-2.5 pt-3 border-t border-[var(--border)]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
                      <span className="flex items-center gap-1">
                        <CheckSquare size={12} />
                        Checklist ({project.checklistDone}/{project.checklistTotal})
                      </span>
                      <span className="font-medium text-[var(--foreground)]">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--muted)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--primary)] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
                    <span className="flex items-center gap-1">
                      <FileText size={12} />
                      {project._count.files} arquivo(s)
                    </span>
                    <span>{project.classificacao || "Sem classificação"}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <ProjectFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(created) => router.push(`/dashboard/projetos/${created.id}`)}
      />

      <ImportProjectsModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => void load()}
      />
    </div>
  );
}
