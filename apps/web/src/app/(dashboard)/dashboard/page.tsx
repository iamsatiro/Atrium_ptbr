"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  FileCheck2,
  FileText,
  Layers,
  TrendingUp,
  UserX,
} from "lucide-react";
import {
  PROJECT_INTERNAL_STATUS_LABELS,
  TEMPLATE_TYPE_LABELS,
  type ProjectInternalStatus,
} from "@atrium/shared";
import { Badge, CardGridSkeleton, useToast } from "@/core";
import {
  getProjectsOverview,
  listProjects,
  type ProjectOverviewData,
  type ProjectSummary,
} from "@/modules/projetos";

export default function DashboardOverviewPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<ProjectOverviewData | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);

  useEffect(() => {
    Promise.all([getProjectsOverview(), listProjects()])
      .then(([ov, proj]) => {
        setOverview(ov);
        setProjects(proj);
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Erro ao carregar visão geral");
      })
      .finally(() => setLoading(false));
  }, [toast]);

  const recentProjects = projects.slice(0, 6);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Visão Geral</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Indicadores operacionais CBMSE e pendências acionáveis dos projetos.
        </p>
      </div>

      {/* Indicadores Principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-[var(--border)] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-[var(--muted-foreground)]">
            <span className="text-xs font-medium">Conversão</span>
            <TrendingUp size={16} />
          </div>
          <p className="text-3xl font-bold">—</p>
          <p className="text-[11px] text-[var(--muted-foreground)]">
            Módulo Propostas em breve
          </p>
        </div>

        <div className="border border-[var(--border)] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-[var(--muted-foreground)]">
            <span className="text-xs font-medium">TMT (CBMSE)</span>
            <Clock size={16} className="text-[var(--primary)]" />
          </div>
          <p className="text-3xl font-bold">
            {loading ? "—" : overview?.tmtDias !== null && overview?.tmtDias !== undefined ? `${overview.tmtDias} d` : "—"}
          </p>
          <p className="text-[11px] text-[var(--muted-foreground)]">
            Tempo médio de tramitação
          </p>
        </div>

        <div className="border border-[var(--border)] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-[var(--muted-foreground)]">
            <span className="text-xs font-medium">Média de Revisões</span>
            <Layers size={16} />
          </div>
          <p className="text-3xl font-bold">
            {loading ? "—" : overview?.mediaRevisoes ?? "—"}
          </p>
          <p className="text-[11px] text-[var(--muted-foreground)]">
            Ciclos médios por projeto
          </p>
        </div>

        <div className="border border-[var(--border)] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-[var(--muted-foreground)]">
            <span className="text-xs font-medium">TMA (Aprovação)</span>
            <FileCheck2 size={16} className="text-emerald-600" />
          </div>
          <p className="text-3xl font-bold">
            {loading ? "—" : overview?.tmaDias !== null && overview?.tmaDias !== undefined ? `${overview.tmaDias} d` : "—"}
          </p>
          <p className="text-[11px] text-[var(--muted-foreground)]">
            Protocolo até aprovação
          </p>
        </div>
      </div>

      {/* Listas Acionáveis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="border border-[var(--border)] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} className="text-red-600" />
              <h2 className="text-sm font-semibold">Projetos com Exigências</h2>
            </div>
            <Badge variant="danger">
              {overview?.projetosComExigencias.length ?? 0}
            </Badge>
          </div>
          {loading ? (
            <p className="text-xs text-[var(--muted-foreground)]">Carregando...</p>
          ) : (overview?.projetosComExigencias.length ?? 0) === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)]">
              Nenhum projeto em exigência no momento.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {overview?.projetosComExigencias.map((item) => (
                <Link
                  key={item.id}
                  href={`/dashboard/projetos/${item.id}`}
                  className="py-2.5 flex items-center justify-between gap-3 hover:text-[var(--primary)] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{item.titulo}</p>
                    <p className="text-xs text-[var(--muted-foreground)] truncate">
                      {item.clientNome}
                      {item.responsibleName ? ` · ${item.responsibleName}` : ""}
                    </p>
                  </div>
                  <ArrowRight size={14} className="shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="border border-[var(--border)] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserX size={16} className="text-amber-600" />
              <h2 className="text-sm font-semibold">Travados no Cliente</h2>
            </div>
            <Badge variant="warning">
              {overview?.projetosTravadosCliente.length ?? 0}
            </Badge>
          </div>
          {loading ? (
            <p className="text-xs text-[var(--muted-foreground)]">Carregando...</p>
          ) : (overview?.projetosTravadosCliente.length ?? 0) === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)]">
              Nenhum projeto pendente de retorno do cliente.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {overview?.projetosTravadosCliente.map((item) => (
                <Link
                  key={item.id}
                  href={`/dashboard/projetos/${item.id}`}
                  className="py-2.5 flex items-center justify-between gap-3 hover:text-[var(--primary)] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{item.titulo}</p>
                    <p className="text-xs text-[var(--muted-foreground)] truncate">
                      {item.clientNome}
                      {item.responsibleName ? ` · ${item.responsibleName}` : ""}
                    </p>
                  </div>
                  <ArrowRight size={14} className="shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Placeholders Futuros */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-dashed border-[var(--border)] rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Propostas aguardando retorno</h3>
            <Badge variant="muted">Em breve</Badge>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            Acompanhe propostas comerciais enviadas assim que o módulo Propostas for ativado.
          </p>
        </div>

        <div className="border border-dashed border-[var(--border)] rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              Contratos enviados pendentes de assinatura
            </h3>
            <Badge variant="muted">Em breve</Badge>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            <FileText size={12} className="inline mr-1" />
            Integração de assinatura de contratos disponível nas próximas evoluções.
          </p>
        </div>
      </div>

      {/* Projetos Recentes */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Projetos Recentes</h2>
          <Link
            href="/dashboard/projetos"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:underline"
          >
            Ver todos
            <ArrowRight size={13} />
          </Link>
        </div>

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : recentProjects.length === 0 ? (
          <div className="border border-dashed border-[var(--border)] rounded-xl p-8 text-center space-y-2">
            <p className="text-sm font-medium">Nenhum projeto cadastrado ainda</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              Comece cadastrando um cliente em CRM e depois crie seu primeiro projeto PSCIP.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentProjects.map((project) => (
              <Link
                key={project.id}
                href={`/dashboard/projetos/${project.id}`}
                className="border border-[var(--border)] rounded-xl p-4 hover:border-[var(--primary)] transition-colors space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold truncate">{project.titulo}</p>
                  <Badge variant="muted">{TEMPLATE_TYPE_LABELS[project.templateType]}</Badge>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] truncate">
                  {project.client.nome}
                </p>
                <div className="flex items-center justify-between pt-2">
                  <Badge variant="default">
                    {PROJECT_INTERNAL_STATUS_LABELS[
                      project.internalStatus as ProjectInternalStatus
                    ] ?? project.internalStatus}
                  </Badge>
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {project.checklistDone}/{project.checklistTotal} itens
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
