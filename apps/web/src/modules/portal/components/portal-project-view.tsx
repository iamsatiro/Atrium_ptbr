"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DAE_STATUS_LABELS,
  DOCUMENT_STATUS_LABELS,
  INSTALLMENT_STATUS_LABELS,
  PROJECT_CLIENT_STATUS_LABELS,
  TEMPLATE_TYPE_LABELS,
  isClientDocumentLocked,
  type DocumentStatusValue,
  type ProjectClientStatus,
} from "@atrium/shared";
import { Badge, formatCurrency, formatDate, useConfirm, useToast } from "@/core";
import { ApiError } from "@/core/utils/api";
import {
  deletePortalProjectFile,
  getPortalContractBilling,
  getPortalProject,
  portalContractPdfUrl,
  portalFileDownloadUrl,
  replacePortalProjectFile,
  uploadPortalProjectFile,
} from "../api";
import type {
  PortalContractBilling,
  PortalProjectDetail,
  PortalProjectFile,
  PortalRequiredDocument,
} from "../types";

type PortalTab = "documentacao" | "dados" | "contrato";
type DocFilter = "TODOS" | "ASSINATURA" | "PENDENTES";

export function PortalProjectView({ projectId }: { projectId: string }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [project, setProject] = useState<PortalProjectDetail | null>(null);
  const [contract, setContract] = useState<PortalContractBilling | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<PortalTab>("documentacao");
  const [docFilter, setDocFilter] = useState<DocFilter>("TODOS");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadTarget = useRef<{
    mode: "create" | "replace";
    requiredDocumentId?: string;
    parentFileId?: string;
    tipoDocumento?: string;
    fileId?: string;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [proj, billing] = await Promise.all([
        getPortalProject(projectId),
        getPortalContractBilling(projectId).catch(() => null),
      ]);
      setProject(proj);
      setContract(billing);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/portal");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Erro ao carregar projeto");
    } finally {
      setLoading(false);
    }
  }, [projectId, router, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const triggerUpload = (target: NonNullable<typeof pendingUploadTarget.current>) => {
    pendingUploadTarget.current = target;
    uploadInputRef.current?.click();
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = pendingUploadTarget.current;
    e.target.value = "";
    pendingUploadTarget.current = null;
    if (!file || !target) return;

    const key = target.fileId ?? target.requiredDocumentId ?? target.parentFileId ?? "upload";
    setBusyKey(key);
    try {
      if (target.mode === "replace" && target.fileId) {
        await replacePortalProjectFile(projectId, target.fileId, file);
        toast.success("Documento substituído com sucesso!");
      } else {
        await uploadPortalProjectFile(projectId, file, {
          requiredDocumentId: target.requiredDocumentId,
          parentFileId: target.parentFileId,
          tipoDocumento: target.tipoDocumento,
        });
        toast.success("Documento enviado com sucesso!");
      }
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar documento");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteFile = async (file: PortalProjectFile) => {
    const ok = await confirm({
      title: "Excluir documento",
      message: `Deseja excluir "${file.nomeOriginal}"?`,
      confirmLabel: "Excluir",
      variant: "danger",
    });
    if (!ok) return;

    setBusyKey(file.id);
    try {
      await deletePortalProjectFile(projectId, file.id);
      toast.success("Documento excluído.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir documento");
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-[var(--muted-foreground)]">
        Carregando informações do projeto...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-sm text-[var(--muted-foreground)]">Projeto não encontrado.</p>
        <Link href="/portal" className="text-sm text-[var(--primary)] hover:underline">
          Voltar para meus projetos
        </Link>
      </div>
    );
  }

  const clientStatusLabel =
    PROJECT_CLIENT_STATUS_LABELS[project.clientStatus as ProjectClientStatus] ??
    project.clientStatus;

  const isIsento = project.daeStatus === "ISENTO";

  const filteredRequiredDocs = project.requiredDocuments.filter((doc) => {
    if (docFilter === "ASSINATURA") return false;
    if (docFilter === "PENDENTES") return !doc.uploadedFile;
    return true;
  });

  const filteredSignatureDocs = project.signatureDocuments.filter((doc) => {
    if (docFilter === "PENDENTES") {
      return !doc.signedFile && !isClientDocumentLocked(doc.statusDocumento);
    }
    return true;
  });

  const fullAddress = [
    project.address.logradouro,
    project.address.numero ? `nº ${project.address.numero}` : null,
    project.address.complemento,
    project.address.bairro,
    project.address.cep ? `CEP ${project.address.cep}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-6">
      <input
        ref={uploadInputRef}
        type="file"
        onChange={handleFileChosen}
        className="hidden"
      />

      {/* Cabeçalho do Projeto */}
      <div className="space-y-3">
        <Link
          href="/portal"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Voltar para meus projetos
        </Link>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h1 className="text-xl font-bold">{project.titulo}</h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
                <Badge variant="info">{clientStatusLabel}</Badge>
                {project.numeroProcessoAtual && (
                  <span>Protocolo CBMSE: {project.numeroProcessoAtual}</span>
                )}
              </div>
            </div>
            <span className="text-sm font-semibold text-[var(--primary)]">
              {project.progress}% concluído
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-[var(--muted)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--primary)] transition-all"
              style={{ width: `${project.progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Cards de Destaque */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card Taxa (DAE) */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Taxa (DAE)</h2>
            <Badge
              variant={
                project.daeStatus === "PAGO" || project.daeStatus === "ISENTO"
                  ? "success"
                  : "warning"
              }
            >
              {DAE_STATUS_LABELS[project.daeStatus]}
            </Badge>
          </div>

          {isIsento ? (
            <div className="space-y-1">
              {project.valorDae != null && (
                <p className="text-sm text-[var(--muted-foreground)] line-through">
                  {formatCurrency(project.valorDae)}
                </p>
              )}
              <p className="text-sm font-semibold text-emerald-500">
                Isento — Você economizou{" "}
                {project.valorDae != null ? formatCurrency(project.valorDae) : "na taxa"}
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-2xl font-bold">
                {project.valorDae != null ? formatCurrency(project.valorDae) : "A definir"}
              </p>
              {project.daeVencimento && (
                <p className="text-xs text-[var(--muted-foreground)]">
                  Vencimento: {formatDate(project.daeVencimento)}
                </p>
              )}
            </div>
          )}

          {project.daeFileId && !isIsento && (
            <a
              href={portalFileDownloadUrl(project.id, project.daeFileId)}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl bg-[var(--primary)] text-white hover:opacity-90"
            >
              <Download className="w-4 h-4" />
              Baixar Boleto DAE
            </a>
          )}
        </div>

        {/* Card Documentação */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Documentação</h2>
            {project.docSummary.pending > 0 ? (
              <Badge variant="warning">
                {project.docSummary.pending} pendente(s)
              </Badge>
            ) : (
              <Badge variant="success">Em dia</Badge>
            )}
          </div>

          <p className="text-2xl font-bold">
            {project.docSummary.completed} de {project.docSummary.total} documentos enviados
          </p>

          {project.docSummary.pending > 0 ? (
            <div className="flex items-center gap-2 text-xs text-amber-500">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Há documentos pendentes de envio ou assinatura na aba Documentação.</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-emerald-500">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Todos os documentos solicitados foram enviados.</span>
            </div>
          )}
        </div>
      </div>

      {/* Abas */}
      <div className="border-b border-[var(--border)] flex gap-1 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("documentacao")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "documentacao"
              ? "border-[var(--primary)] text-[var(--primary)]"
              : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`}
        >
          <FileCheck2 className="w-4 h-4" />
          Documentação
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("dados")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "dados"
              ? "border-[var(--primary)] text-[var(--primary)]"
              : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`}
        >
          <Building2 className="w-4 h-4" />
          Dados da Edificação
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("contrato")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "contrato"
              ? "border-[var(--primary)] text-[var(--primary)]"
              : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Contrato e Pagamento
        </button>
      </div>

      {/* Aba Documentação */}
      {activeTab === "documentacao" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "TODOS", label: "Todos" },
                { key: "ASSINATURA", label: "Requer Assinatura" },
                { key: "PENDENTES", label: "Pendentes" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setDocFilter(f.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  docFilter === f.key
                    ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                    : "border-[var(--border)] hover:bg-[var(--muted)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredSignatureDocs.map((doc) => {
              const locked = isClientDocumentLocked(doc.statusDocumento);
              const signed = doc.signedFile;
              const signedLocked = signed
                ? isClientDocumentLocked(signed.statusDocumento)
                : false;
              const statusLabel = doc.statusDocumento
                ? DOCUMENT_STATUS_LABELS[doc.statusDocumento as DocumentStatusValue] ??
                  doc.statusDocumento
                : "Pendente assinatura";

              return (
                <div
                  key={doc.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="w-4 h-4 text-[var(--primary)] shrink-0" />
                      <span className="text-sm font-medium truncate">{doc.nomeOriginal}</span>
                      <Badge variant="warning">Requer Assinatura</Badge>
                      <Badge variant={locked || signed ? "success" : "muted"}>
                        {signed ? "Assinado enviado" : statusLabel}
                      </Badge>
                    </div>
                    {doc.tipoDocumento && (
                      <p className="text-xs text-[var(--muted-foreground)]">{doc.tipoDocumento}</p>
                    )}
                    {signed && (
                      <p className="text-xs text-emerald-500">
                        Enviado por você: {signed.nomeOriginal}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={portalFileDownloadUrl(project.id, doc.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Baixar
                    </a>
                    {signed ? (
                      <>
                        <a
                          href={portalFileDownloadUrl(project.id, signed.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Baixar Assinado
                        </a>
                        {!signedLocked && (
                          <>
                            <button
                              type="button"
                              disabled={busyKey === signed.id}
                              onClick={() =>
                                triggerUpload({
                                  mode: "replace",
                                  fileId: signed.id,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Substituir
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === signed.id}
                              onClick={() => handleDeleteFile(signed)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Excluir
                            </button>
                          </>
                        )}
                      </>
                    ) : (
                      !locked && (
                        <button
                          type="button"
                          disabled={busyKey === doc.id}
                          onClick={() =>
                            triggerUpload({
                              mode: "create",
                              parentFileId: doc.id,
                              tipoDocumento: doc.tipoDocumento ?? undefined,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--primary)] text-white hover:opacity-90 disabled:opacity-50"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Enviar Assinado
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}

            {filteredRequiredDocs.map((reqDoc: PortalRequiredDocument) => {
              const uploaded = reqDoc.uploadedFile;
              const locked = uploaded ? isClientDocumentLocked(uploaded.statusDocumento) : false;

              return (
                <div
                  key={reqDoc.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="w-4 h-4 text-[var(--muted-foreground)] shrink-0" />
                      <span className="text-sm font-medium">{reqDoc.titulo}</span>
                      {uploaded ? (
                        <Badge variant={locked ? "success" : "info"}>
                          {uploaded.statusDocumento
                            ? DOCUMENT_STATUS_LABELS[uploaded.statusDocumento] ??
                              uploaded.statusDocumento
                            : "Enviado"}
                        </Badge>
                      ) : (
                        <Badge variant="warning">Pendente</Badge>
                      )}
                    </div>
                    {uploaded && (
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Arquivo: {uploaded.nomeOriginal}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {uploaded ? (
                      <>
                        <a
                          href={portalFileDownloadUrl(project.id, uploaded.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Baixar
                        </a>
                        {!locked && (
                          <>
                            <button
                              type="button"
                              disabled={busyKey === uploaded.id}
                              onClick={() =>
                                triggerUpload({
                                  mode: "replace",
                                  fileId: uploaded.id,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Substituir
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === uploaded.id}
                              onClick={() => handleDeleteFile(uploaded)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Excluir
                            </button>
                          </>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busyKey === reqDoc.id}
                        onClick={() =>
                          triggerUpload({
                            mode: "create",
                            requiredDocumentId: reqDoc.id,
                            tipoDocumento: reqDoc.tipoDocumento ?? undefined,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--primary)] text-white hover:opacity-90 disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Anexar Documento
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredRequiredDocs.length === 0 && filteredSignatureDocs.length === 0 && (
              <div className="rounded-xl border border-[var(--border)] p-8 text-center text-sm text-[var(--muted-foreground)]">
                Nenhum documento encontrado para o filtro selecionado.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Aba Dados da Edificação */}
      {activeTab === "dados" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: "Nº Protocolo CBMSE", value: project.numeroProcessoAtual || "—" },
            { label: "Responsável Técnico", value: project.responsibleUser?.name || "—" },
            {
              label: "Tipo do Processo",
              value: project.projectTypeName || TEMPLATE_TYPE_LABELS[project.templateType],
            },
            { label: "Endereço Completo", value: fullAddress || "—" },
            {
              label: "Classificação / Subclassificação",
              value:
                [project.classificacao, project.subclassificacao].filter(Boolean).join(" / ") ||
                "—",
            },
            {
              label: "Lotação Máxima",
              value: project.lotacao != null ? `${project.lotacao} pessoas` : "—",
            },
            { label: "Pavimentos", value: project.pavimentos != null ? String(project.pavimentos) : "—" },
            { label: "Altura", value: project.altura != null ? `${project.altura} m` : "—" },
            {
              label: "Área (Total / Construída / Análise)",
              value: [
                project.area != null ? `Total: ${project.area} m²` : null,
                project.areaConstruida != null ? `Constr.: ${project.areaConstruida} m²` : null,
                project.areaAnalise != null ? `Análise: ${project.areaAnalise} m²` : null,
              ]
                .filter(Boolean)
                .join(" · ") || "—",
            },
            {
              label: "Carga de Incêndio",
              value: project.cargaIncendio != null ? `${project.cargaIncendio} MJ/m²` : "—",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-1"
            >
              <p className="text-xs text-[var(--muted-foreground)]">{item.label}</p>
              <p className="text-sm font-medium">{item.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Aba Contrato e Pagamento */}
      {activeTab === "contrato" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Contrato de Prestação de Serviços</h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                {contract?.hasContractPdf
                  ? contract.contratoArquivoNome ?? "contrato.pdf"
                  : "Contrato ainda não disponibilizado."}
              </p>
            </div>
            {contract?.hasContractPdf && (
              <a
                href={portalContractPdfUrl(project.id)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[var(--primary)] text-white hover:opacity-90"
              >
                <Download className="w-4 h-4" />
                Baixar Contrato PDF
              </a>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-[var(--muted-foreground)]">Valor Total</p>
                <p className="text-lg font-bold">
                  {contract?.pagamentoValorTotal != null
                    ? formatCurrency(contract.pagamentoValorTotal)
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--muted-foreground)]">Condições de Pagamento</p>
                <p className="text-sm font-medium">{contract?.pagamentoCondicoes || "—"}</p>
              </div>
            </div>

            {contract && contract.installments.length > 0 ? (
              <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Parcelas
                </h3>
                <div className="space-y-2">
                  {contract.installments.map((inst) => (
                    <div
                      key={inst.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm"
                    >
                      <div>
                        <p className="font-medium">{inst.descricao}</p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          Vencimento: {formatDate(inst.vencimento)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold">{formatCurrency(inst.valor)}</span>
                        <Badge
                          variant={
                            inst.status === "PAGO"
                              ? "success"
                              : inst.status === "ATRASADO"
                                ? "danger"
                                : "warning"
                          }
                        >
                          {INSTALLMENT_STATUS_LABELS[inst.status]}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--muted-foreground)]">
                Nenhuma parcela cadastrada.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
