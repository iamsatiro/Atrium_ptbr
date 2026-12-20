"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, Flame, Users } from "lucide-react";
import {
  PROJECT_INTERNAL_STATUS_LABELS,
  TEMPLATE_TYPE_LABELS,
  type ProjectInternalStatus,
} from "@atrium/shared";
import { Badge, CardGridSkeleton, useToast } from "@/core";
import { listClients } from "@/modules/crm";
import { listContracts } from "@/modules/financeiro";
import { listProjects, type ProjectSummary } from "@/modules/projetos";

export default function DashboardOverviewPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [clientCount, setClientCount] = useState(0);
  const [contractCount, setContractCount] = useState(0);

  useEffect(() => {
    Promise.all([listProjects(), listClients(), listContracts()])
      .then(([proj, cli, ctr]) => {
        setProjects(proj);
        setClientCount(cli.length);
        setContractCount(ctr.length);
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Erro ao carregar visão geral");
      })
      .finally(() => setLoading(false));
  }, [toast]);

  const activeProjects = projects.filter((p) => p.internalStatus !== "ARQUIVADO").length;
  const recentProjects = projects.slice(0, 6);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Visão Geral</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Resumo dos módulos ativos do Satyr.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/dashboard/projetos"
          className="border border-[var(--border)] rounded-xl p-5 hover:border-[var(--primary)] transition-colors space-y-2"
        >
          <div className="flex items-center justify-between text-[var(--muted-foreground)]">
            <span className="text-xs font-medium">Total de Projetos</span>
            <Flame size={16} />
          </div>
          <p className="text-3xl font-bold">{loading ? "—" : projects.length}</p>
        </Link>

        <Link
          href="/dashboard/projetos"
          className="border border-[var(--border)] rounded-xl p-5 hover:border-[var(--primary)] transition-colors space-y-2"
        >
          <div className="flex items-center justify-between text-[var(--muted-foreground)]">
            <span className="text-xs font-medium">Projetos Ativos</span>
            <Flame size={16} className="text-[var(--primary)]" />
          </div>
          <p className="text-3xl font-bold">{loading ? "—" : activeProjects}</p>
        </Link>

        <Link
          href="/dashboard/crm"
          className="border border-[var(--border)] rounded-xl p-5 hover:border-[var(--primary)] transition-colors space-y-2"
        >
          <div className="flex items-center justify-between text-[var(--muted-foreground)]">
            <span className="text-xs font-medium">Clientes (CRM)</span>
            <Users size={16} />
          </div>
          <p className="text-3xl font-bold">{loading ? "—" : clientCount}</p>
        </Link>

        <Link
          href="/dashboard/financeiro"
          className="border border-[var(--border)] rounded-xl p-5 hover:border-[var(--primary)] transition-colors space-y-2"
        >
          <div className="flex items-center justify-between text-[var(--muted-foreground)]">
            <span className="text-xs font-medium">Contratos (Base)</span>
            <FileText size={16} />
          </div>
          <p className="text-3xl font-bold">{loading ? "—" : contractCount}</p>
        </Link>
      </div>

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
            <div className="pt-2 flex items-center justify-center gap-3">
              <Link
                href="/dashboard/crm"
                className="px-3.5 py-2 text-xs border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
              >
                Ir para Clientes
              </Link>
              <Link
                href="/dashboard/projetos"
                className="px-3.5 py-2 text-xs bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90"
              >
                Ir para Projetos
              </Link>
            </div>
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
