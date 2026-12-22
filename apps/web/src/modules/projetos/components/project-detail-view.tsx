"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckSquare,
  CreditCard,
  FileText,
  KeyRound,
  MessageSquare,
  Sliders,
  Trash2,
} from "lucide-react";
import {
  PROJECT_CLIENT_STATUS_LABELS,
  PROJECT_INTERNAL_STATUS_LABELS,
  TEMPLATE_TYPE_LABELS,
  type ProjectClientStatus,
  type ProjectInternalStatus,
} from "@atrium/shared";
import {
  Badge,
  TableSkeleton,
  formatCurrency,
  useConfirm,
  useToast,
} from "@/core";
import { apiFetch } from "@/core/utils/api";
import { deleteProject, getProject } from "../api";
import type { Project } from "../types";
import { ProjectChecklistTab } from "./project-checklist-tab";
import { ProjectCommentsTab } from "./project-comments-tab";
import { ProjectContractBillingTab } from "./project-contract-billing-tab";
import { ProjectFilesTab } from "./project-files-tab";
import { ProjectTechnicalTab } from "./project-technical-tab";
import { SendClientAccessModal } from "./send-client-access-modal";

type TabKey = "tecnico" | "checklist" | "arquivos" | "comentarios" | "contrato";

export function ProjectDetailView({ projectId }: { projectId: string }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("tecnico");
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [canAccessContractBilling, setCanAccessContractBilling] = useState(false);
  const [canEditContractBilling, setCanEditContractBilling] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{
      role?: string;
      canAccessContractBilling?: boolean;
      canEditContractBilling?: boolean;
    }>("/usuarios/me-permissions")
      .then((perms) => {
        setUserRole(perms.role ?? null);
        setCanAccessContractBilling(Boolean(perms.canAccessContractBilling));
        setCanEditContractBilling(Boolean(perms.canEditContractBilling));
      })
      .catch(() => {
        setUserRole(null);
        setCanAccessContractBilling(false);
        setCanEditContractBilling(false);
      });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getProject(projectId);
      setProject(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar projeto");
    } finally {
      setLoading(false);
    }
  }, [projectId, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async () => {
    if (!project) return;
    const ok = await confirm({
      title: "Excluir projeto",
      message: `Excluir "${project.titulo}" e todos os seus checklists e arquivos?`,
      confirmLabel: "Excluir",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteProject(project.id);
      toast.success("Projeto excluído.");
      router.push("/dashboard/projetos");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao excluir projeto");
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/projetos"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft size={16} />
          Voltar para Projetos
        </Link>
        <p className="text-sm text-[var(--muted-foreground)]">Projeto não encontrado.</p>
      </div>
    );
  }

  const totalItems = project.checklistGroups.reduce((acc, g) => acc + g.items.length, 0);
  const doneItems = project.checklistGroups.reduce(
    (acc, g) => acc + g.items.filter((i) => i.concluido).length,
    0,
  );

  const tabs: { key: TabKey; label: string; icon: typeof Sliders }[] = [
    { key: "tecnico", label: "Dados Técnicos & CBMSE", icon: Sliders },
    {
      key: "checklist",
      label: `Checklist (${doneItems}/${totalItems})`,
      icon: CheckSquare,
    },
    {
      key: "arquivos",
      label: `Arquivos (${project.files.length})`,
      icon: FileText,
    },
    {
      key: "comentarios",
      label: "Comentários",
      icon: MessageSquare,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/dashboard/projetos"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft size={14} />
          Voltar para Projetos
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">{project.titulo}</h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <span className="font-medium text-[var(--foreground)]">
                {project.client.nome}
              </span>
              {project.contract && (
                <span>· Contrato {formatCurrency(project.contract.valor)}</span>
              )}
              <Badge variant="muted">
                {TEMPLATE_TYPE_LABELS[project.templateType]}
              </Badge>
              <Badge variant="default">
                Interno:{" "}
                {PROJECT_INTERNAL_STATUS_LABELS[
                  project.internalStatus as ProjectInternalStatus
                ] ?? project.internalStatus}
              </Badge>
              <Badge variant="info">
                Cliente:{" "}
                {PROJECT_CLIENT_STATUS_LABELS[
                  project.clientStatus as ProjectClientStatus
                ] ?? project.clientStatus}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAccessModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[var(--primary)] text-white hover:opacity-90 transition-opacity"
            >
              <KeyRound size={14} />
              Enviar Acesso do Cliente
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-red-500/30 text-red-600 rounded-lg hover:bg-red-500/10 transition-colors"
            >
              <Trash2 size={14} />
              Excluir Projeto
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-[var(--border)] flex gap-1 overflow-x-auto">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === key
                ? "border-[var(--primary)] text-[var(--primary)]"
                : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
        {canAccessContractBilling && (
          <button
            type="button"
            onClick={() => setActiveTab("contrato")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "contrato"
                ? "border-[var(--primary)] text-[var(--primary)]"
                : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            <CreditCard size={15} />
            Contrato e Pagamento
          </button>
        )}
      </div>

      {/* Conteúdo */}
      {activeTab === "tecnico" && (
        <ProjectTechnicalTab project={project} onUpdated={setProject} />
      )}
      {activeTab === "checklist" && (
        <ProjectChecklistTab
          projectId={project.id}
          groups={project.checklistGroups}
          onChange={(checklistGroups) =>
            setProject((prev) => (prev ? { ...prev, checklistGroups } : prev))
          }
        />
      )}
      {activeTab === "arquivos" && (
        <ProjectFilesTab
          projectId={project.id}
          projectTitle={project.titulo}
          client={project.client}
          files={project.files}
          onChange={(files) =>
            setProject((prev) => (prev ? { ...prev, files } : prev))
          }
        />
      )}
      {activeTab === "contrato" && canAccessContractBilling && (
        <ProjectContractBillingTab
          projectId={project.id}
          canEdit={canEditContractBilling}
        />
      )}

      {accessModalOpen && (
        <SendClientAccessModal
          projectId={project.id}
          client={project.client}
          canRevoke={userRole === "owner" || userRole === "admin"}
          onClose={() => setAccessModalOpen(false)}
        />
      )}
      {activeTab === "comentarios" && <ProjectCommentsTab projectId={project.id} />}
    </div>
  );
}
