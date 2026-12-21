"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Mail,
  MessageCircle,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import {
  DOCUMENT_STATUSES,
  DOCUMENT_STATUS_LABELS,
  DOCUMENT_TYPES,
  FILE_CATEGORIES,
  FILE_CATEGORY_LABELS,
  FILE_UPLOADERS,
  FILE_UPLOADER_LABELS,
  type DocumentStatusValue,
  type FileCategoryValue,
  type FileReviewFlag,
  type FileUploaderValue,
} from "@atrium/shared";
import { Badge, EmptyState, formatDate, useConfirm, useToast } from "@/core";
import {
  createRequiredDocument,
  deleteProjectFile,
  deleteRequiredDocument,
  listRequiredDocuments,
  projectFileDownloadUrl,
  sendProjectFilesForSignature,
  updateProjectFileValidation,
  uploadProjectFile,
} from "../api";
import type { ProjectClientRef, ProjectFile, ProjectRequiredDocument } from "../types";
import { SignatureReportModal } from "./signature-report-modal";

const PdfPreviewModal = dynamic(
  () => import("./pdf-preview-modal").then((mod) => mod.PdfPreviewModal),
  { ssr: false },
);

type SignatureFilter = "TODAS" | "VALIDA" | "INVALIDA" | "PENDENTE" | "NAO_EXIGIDA";

const SIGNATURE_FILTERS: { key: SignatureFilter; label: string }[] = [
  { key: "TODAS", label: "Todos os status" },
  { key: "VALIDA", label: "Válida" },
  { key: "INVALIDA", label: "Inválida" },
  { key: "PENDENTE", label: "Pendente" },
  { key: "NAO_EXIGIDA", label: "Não exigida" },
];

function matchesSignatureFilter(file: ProjectFile, filter: SignatureFilter): boolean {
  switch (filter) {
    case "VALIDA":
      return file.exigeAssinatura && file.assinaturaValida === true;
    case "INVALIDA":
      return file.exigeAssinatura && file.assinaturaValida === false;
    case "PENDENTE":
      return file.exigeAssinatura && file.assinaturaValida === null;
    case "NAO_EXIGIDA":
      return !file.exigeAssinatura;
    case "TODAS":
    default:
      return true;
  }
}

export function ProjectFilesTab({
  projectId,
  projectTitle,
  client,
  files,
  onChange,
}: {
  projectId: string;
  projectTitle?: string;
  client?: ProjectClientRef;
  files: ProjectFile[];
  onChange: (files: ProjectFile[]) => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<FileCategoryValue | "TODAS">("TODAS");
  const [signatureFilter, setSignatureFilter] = useState<SignatureFilter>("TODAS");
  const [uploadCategory, setUploadCategory] = useState<FileCategoryValue>("DOCUMENTOS");
  const [uploadBy, setUploadBy] = useState<FileUploaderValue>("INTERNO");
  const [uploadRevisao, setUploadRevisao] = useState("R00");
  const [uploadTipoDocumento, setUploadTipoDocumento] = useState("");
  const [exigeAssinatura, setExigeAssinatura] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);

  const [reportFile, setReportFile] = useState<ProjectFile | null>(null);
  const [previewFile, setPreviewFile] = useState<ProjectFile | null>(null);
  const [requiredDocs, setRequiredDocs] = useState<ProjectRequiredDocument[]>([]);
  const [newReqTitle, setNewReqTitle] = useState("");
  const [newReqType, setNewReqType] = useState("");
  const [addingReq, setAddingReq] = useState(false);

  useEffect(() => {
    listRequiredDocuments(projectId)
      .then(setRequiredDocs)
      .catch(() => {
        // silent fallback
      });
  }, [projectId]);

  const handleAddRequiredDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReqTitle.trim()) return;
    setAddingReq(true);
    try {
      const created = await createRequiredDocument(projectId, {
        titulo: newReqTitle.trim(),
        tipoDocumento: newReqType || null,
        obrigatorio: true,
      });
      setRequiredDocs((prev) => [...prev, created]);
      setNewReqTitle("");
      setNewReqType("");
      toast.success("Documento mínimo adicionado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao adicionar documento mínimo");
    } finally {
      setAddingReq(false);
    }
  };

  const handleDeleteRequiredDoc = async (docId: string) => {
    try {
      await deleteRequiredDocument(projectId, docId);
      setRequiredDocs((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao remover documento mínimo");
    }
  };

  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailTo, setEmailTo] = useState(client?.responsavelEmail ?? "");
  const [emailSubject, setEmailSubject] = useState(
    `Documentos para assinatura — ${projectTitle ?? "Projeto"}`,
  );
  const [emailMessage, setEmailMessage] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);

  const [whatsModalOpen, setWhatsModalOpen] = useState(false);
  const [whatsPhone, setWhatsPhone] = useState(client?.responsavelTelefone ?? "");
  const [whatsMessage, setWhatsMessage] = useState(
    `Olá${client?.responsavelNome ? ` ${client.responsavelNome}` : ""}, informamos que os documentos do projeto "${projectTitle ?? ""}" foram enviados por e-mail para assinatura. Caso prefira, podemos enviar também por aqui no WhatsApp.`,
  );

  const pendingInternalFiles = files.filter(
    (f) => f.statusDocumento === "PENDENTE_ASSINATURA" && f.enviadoPor === "INTERNO",
  );

  const filtered = files.filter((f) => {
    const categoryOk =
      selectedCategory === "TODAS" || f.categoria === selectedCategory;
    return categoryOk && matchesSignatureFilter(f, signatureFilter);
  });

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;
    setUploading(true);
    const createdList: ProjectFile[] = [];
    let failedCount = 0;

    try {
      for (let i = 0; i < selected.length; i += 1) {
        const file = selected[i];
        setUploadProgress(
          selected.length > 1
            ? `Enviando ${i + 1}/${selected.length}...`
            : "Enviando e validando...",
        );
        try {
          const created = await uploadProjectFile(projectId, file, {
            categoria: uploadCategory,
            enviadoPor: uploadBy,
            exigeAssinatura,
            revisao: uploadRevisao,
            tipoDocumento: uploadTipoDocumento || undefined,
          });
          createdList.push(created);
        } catch (err) {
          failedCount += 1;
          toast.error(
            `Falha em "${file.name}": ${err instanceof Error ? err.message : "Erro no upload"}`,
          );
        }
      }

      if (createdList.length > 0) {
        onChange([...createdList, ...files]);
        if (selected.length === 1) {
          const created = createdList[0];
          if (exigeAssinatura && created.assinaturaValida === false) {
            toast.error(`"${created.nomeOriginal}" enviado, porém assinatura inválida.`);
          } else if (exigeAssinatura && created.assinaturaValida === null) {
            toast.success(`"${created.nomeOriginal}" enviado (validação pendente).`);
          } else {
            toast.success(`"${created.nomeOriginal}" enviado!`);
          }
        } else {
          toast.success(
            `${createdList.length} arquivo(s) enviado(s)${failedCount > 0 ? ` (${failedCount} com erro)` : ""}.`,
          );
        }
      }
    } finally {
      setUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (file: ProjectFile) => {
    const ok = await confirm({
      title: "Excluir arquivo",
      message: `Tem certeza que deseja excluir "${file.nomeOriginal}"?`,
      confirmLabel: "Excluir",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteProjectFile(projectId, file.id);
      onChange(files.filter((f) => f.id !== file.id));
      toast.success("Arquivo excluído.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir arquivo");
    }
  };

  const handleFileUpdated = (updated: ProjectFile) => {
    onChange(files.map((f) => (f.id === updated.id ? updated : f)));
    setReportFile(updated);
  };

  return (
    <div className="space-y-6">
      {/* Área de Upload */}
      <div className="border border-[var(--border)] rounded-xl p-5 space-y-4 bg-[var(--muted)]/20">
        <h3 className="text-sm font-semibold">Enviar Arquivo</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="space-y-1">
            <label className="text-xs font-medium">Categoria</label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as FileCategoryValue)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            >
              {FILE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {FILE_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">Tipo de Documento</label>
            <select
              value={uploadTipoDocumento}
              onChange={(e) => setUploadTipoDocumento(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            >
              <option value="">Selecionar tipo...</option>
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">Revisão</label>
            <input
              type="text"
              value={uploadRevisao}
              onChange={(e) => setUploadRevisao(e.target.value)}
              placeholder="Ex: R00"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">Enviado por</label>
            <select
              value={uploadBy}
              onChange={(e) => setUploadBy(e.target.value as FileUploaderValue)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            >
              {FILE_UPLOADERS.map((u) => (
                <option key={u} value={u}>
                  {FILE_UPLOADER_LABELS[u]}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs h-[38px] px-3 border border-[var(--border)] rounded-lg bg-[var(--background)] cursor-pointer">
            <input
              type="checkbox"
              checked={exigeAssinatura}
              onChange={(e) => setExigeAssinatura(e.target.checked)}
              className="accent-[var(--primary)]"
            />
            Exige assinatura digital
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileSelected}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            <Upload size={15} />
            {uploading ? (uploadProgress ?? "Enviando...") : "Selecionar e Enviar Arquivo(s)"}
          </button>

          <button
            type="button"
            onClick={() => {
              setEmailTo(client?.responsavelEmail ?? "");
              setEmailSubject(`Documentos para assinatura — ${projectTitle ?? "Projeto"}`);
              setEmailMessage("");
              setEmailModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 border border-[var(--border)] rounded-lg text-sm font-medium bg-[var(--background)] hover:bg-[var(--muted)] transition-colors"
          >
            <Mail size={15} />
            Enviar p/ Assinatura (E-mail)
            {pendingInternalFiles.length > 0 && (
              <Badge variant="info">{pendingInternalFiles.length}</Badge>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setWhatsPhone(client?.responsavelTelefone ?? "");
              setWhatsMessage(
                `Olá${client?.responsavelNome ? ` ${client.responsavelNome}` : ""}, informamos que os documentos do projeto "${projectTitle ?? ""}" foram enviados por e-mail para assinatura. Caso prefira, podemos enviar também por aqui no WhatsApp.`,
              );
              setWhatsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 border border-emerald-600/30 text-emerald-700 dark:text-emerald-400 rounded-lg text-sm font-medium bg-[var(--background)] hover:bg-emerald-500/10 transition-colors"
          >
            <MessageCircle size={15} />
            Lembrete WhatsApp
          </button>
        </div>
      </div>

      {/* Filtros por Categoria e Status de Assinatura (RF-08) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["TODAS", ...FILE_CATEGORIES] as const).map((cat) => {
            const count =
              cat === "TODAS"
                ? files.length
                : files.filter((f) => f.categoria === cat).length;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                    : "border-[var(--border)] hover:bg-[var(--muted)]"
                }`}
              >
                {cat === "TODAS" ? "Todas" : FILE_CATEGORY_LABELS[cat]} ({count})
              </button>
            );
          })}
        </div>

        <select
          aria-label="Filtrar por status da assinatura"
          value={signatureFilter}
          onChange={(e) => setSignatureFilter(e.target.value as SignatureFilter)}
          className="px-3 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-[var(--background)] sm:w-48"
        >
          {SIGNATURE_FILTERS.map((sf) => (
            <option key={sf.key} value={sf.key}>
              {sf.label}
            </option>
          ))}
        </select>
      </div>

      {/* Documentação Mínima do Projeto (visível no Portal do Cliente) */}
      <div className="border border-[var(--border)] rounded-xl p-4 space-y-3 bg-[var(--card)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Documentação Mínima (Portal do Cliente)</h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Lista de documentos solicitados ao cliente no portal.
            </p>
          </div>
          <span className="text-xs text-[var(--muted-foreground)]">
            {requiredDocs.length} {requiredDocs.length === 1 ? "item" : "itens"}
          </span>
        </div>

        <form onSubmit={handleAddRequiredDoc} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={newReqTitle}
            onChange={(e) => setNewReqTitle(e.target.value)}
            placeholder="Ex: Procuração assinada, Contrato social..."
            className="flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-[var(--background)]"
          />
          <select
            value={newReqType}
            onChange={(e) => setNewReqType(e.target.value)}
            className="px-3 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-[var(--background)]"
          >
            <option value="">Tipo (opcional)</option>
            {DOCUMENT_TYPES.map((dt) => (
              <option key={dt} value={dt}>
                {dt}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={addingReq || !newReqTitle.trim()}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--primary)] text-white hover:opacity-90 disabled:opacity-50"
          >
            {addingReq ? "Adicionando..." : "+ Adicionar"}
          </button>
        </form>

        {requiredDocs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {requiredDocs.map((doc) => (
              <span
                key={doc.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border border-[var(--border)] bg-[var(--background)]"
              >
                <span>{doc.titulo}</span>
                {doc.tipoDocumento && (
                  <span className="text-[10px] text-[var(--muted-foreground)]">
                    ({doc.tipoDocumento})
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteRequiredDoc(doc.id)}
                  className="text-[var(--muted-foreground)] hover:text-red-500"
                  title="Remover"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Lista de Arquivos */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nenhum arquivo encontrado"
          description="Ajuste os filtros ou envie documentos, pranchas, ofícios ou arquivos do projeto anterior."
        />
      ) : (
        <div className="border border-[var(--border)] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--muted)]/60 border-b border-[var(--border)] text-left text-xs text-[var(--muted-foreground)]">
              <tr>
                <th className="py-3 px-4 font-medium">Arquivo</th>
                <th className="py-3 px-4 font-medium">Revisão</th>
                <th className="py-3 px-4 font-medium">Tipo</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Categoria</th>
                <th className="py-3 px-4 font-medium">Origem</th>
                <th className="py-3 px-4 font-medium">Assinatura</th>
                <th className="py-3 px-4 font-medium">Enviado em</th>
                <th className="py-3 px-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((file) => {
                const isPdf = file.nomeOriginal.toLowerCase().endsWith(".pdf");
                const flags: FileReviewFlag[] = Array.isArray(file.reviewFlags)
                  ? file.reviewFlags
                  : [];
                const tooltipText = flags
                  .map((fl) =>
                    fl.expected
                      ? `${fl.message} (Esperado: ${fl.expected}${fl.found ? ` | Encontrado: ${fl.found}` : ""})`
                      : fl.message,
                  )
                  .join("\n");
                const hasOver5Mb = flags.some((fl) => fl.code === "FILE_OVER_5MB");
                const hasNonPdf = flags.some((fl) => fl.code === "NON_PDF_FILE");
                const hasDataDivergence = flags.some((fl) =>
                  [
                    "CNPJ_MISMATCH",
                    "CEP_MISMATCH",
                    "ADDRESS_MISMATCH",
                    "PROJECT_DATA_MISSING",
                  ].includes(fl.code),
                );
                return (
                  <tr key={file.id} className="hover:bg-[var(--muted)]/30">
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-medium truncate">{file.nomeOriginal}</div>
                      {flags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1" title={tooltipText}>
                          {hasOver5Mb && (
                            <Badge variant="warning" className="gap-1 text-[10px]">
                              <AlertTriangle size={10} />
                              {">"} 5 MB
                            </Badge>
                          )}
                          {hasNonPdf && (
                            <Badge variant="warning" className="gap-1 text-[10px]">
                              <AlertTriangle size={10} />
                              Não é PDF
                            </Badge>
                          )}
                          {hasDataDivergence && (
                            <Badge variant="danger" className="gap-1 text-[10px]">
                              <AlertTriangle size={10} />
                              Divergência de dados
                            </Badge>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono">
                      {file.revisao || "—"}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--muted-foreground)] max-w-[160px] truncate">
                      {file.tipoDocumento || "—"}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Status do documento ${file.nomeOriginal}`}
                        value={file.statusDocumento ?? ""}
                        onChange={async (e) => {
                          const nextStatus = (e.target.value || null) as DocumentStatusValue | null;
                          try {
                            const updated = await updateProjectFileValidation(
                              projectId,
                              file.id,
                              { statusDocumento: nextStatus },
                            );
                            onChange(files.map((f) => (f.id === updated.id ? updated : f)));
                            toast.success("Status atualizado.");
                          } catch (err) {
                            toast.error(
                              err instanceof Error ? err.message : "Erro ao atualizar status",
                            );
                          }
                        }}
                        className="px-2 py-1 text-xs border border-[var(--border)] rounded-md bg-[var(--background)]"
                      >
                        <option value="">Sem status</option>
                        {DOCUMENT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {DOCUMENT_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="muted">{FILE_CATEGORY_LABELS[file.categoria]}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={file.enviadoPor === "INTERNO" ? "info" : "default"}>
                        {FILE_UPLOADER_LABELS[file.enviadoPor]}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      {!file.exigeAssinatura ? (
                        <span className="text-xs text-[var(--muted-foreground)]">Não exigida</span>
                      ) : file.assinaturaValida === true ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 size={11} />
                          Válida
                        </Badge>
                      ) : file.assinaturaValida === false ? (
                        <Badge variant="danger" className="gap-1">
                          <XCircle size={11} />
                          Inválida
                        </Badge>
                      ) : (
                        <Badge variant="warning">Pendente</Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--muted-foreground)]">
                      {formatDate(file.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        {isPdf && (
                          <button
                            type="button"
                            onClick={() => setPreviewFile(file)}
                            className="p-1.5 rounded-lg hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                            title="Visualizar PDF"
                          >
                            <Eye size={15} />
                          </button>
                        )}
                        {file.exigeAssinatura && (
                          <button
                            type="button"
                            onClick={() => setReportFile(file)}
                            className="p-1.5 rounded-lg hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                            title="Ver relatório de validação"
                          >
                            <ShieldCheck size={15} />
                          </button>
                        )}
                        <a
                          href={projectFileDownloadUrl(projectId, file.id)}
                          className="p-1.5 rounded-lg hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                          title="Baixar arquivo"
                        >
                          <Download size={15} />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDelete(file)}
                          className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--muted-foreground)] hover:text-red-600"
                          title="Excluir arquivo"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {reportFile && (
        <SignatureReportModal
          projectId={projectId}
          file={reportFile}
          onClose={() => setReportFile(null)}
          onUpdated={handleFileUpdated}
        />
      )}

      {previewFile && (
        <PdfPreviewModal
          projectId={projectId}
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}

      {emailModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEmailModalOpen(false);
          }}
        >
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Mail size={18} className="text-[var(--primary)]" />
                <h3 className="text-base font-semibold">Enviar Documentos para Assinatura</h3>
              </div>
              <button
                type="button"
                onClick={() => setEmailModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--muted)]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 space-y-1.5">
                <p className="text-xs font-medium">
                  Documentos selecionados (Origem: Interno · Status: Pendente assinatura):
                </p>
                {pendingInternalFiles.length === 0 ? (
                  <p className="text-xs text-amber-600">
                    Nenhum documento interno com status &quot;Pendente assinatura&quot; encontrado.
                  </p>
                ) : (
                  <ul className="text-xs text-[var(--muted-foreground)] list-disc pl-4 space-y-0.5">
                    {pendingInternalFiles.map((f) => (
                      <li key={f.id}>{f.nomeOriginal}</li>
                    ))}
                  </ul>
                )}
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  Todos os arquivos serão anexados individualmente (sem compactar) em um único e-mail.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">E-mail de destino *</label>
                <input
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  placeholder="cliente@empresa.com"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Assunto</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Mensagem (opcional)</label>
                <textarea
                  rows={3}
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  placeholder="Mensagem personalizada para o cliente..."
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setEmailModalOpen(false)}
                  className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={sendingEmail || pendingInternalFiles.length === 0 || !emailTo.trim()}
                  onClick={async () => {
                    setSendingEmail(true);
                    try {
                      const res = await sendProjectFilesForSignature(projectId, {
                        to: emailTo.trim(),
                        subject: emailSubject.trim() || undefined,
                        message: emailMessage.trim() || undefined,
                      });
                      toast.success(
                        `${res.fileCount} documento(s) enviado(s) para ${res.to}!`,
                      );
                      setEmailModalOpen(false);
                    } catch (err) {
                      toast.error(
                        err instanceof Error ? err.message : "Falha ao enviar e-mail",
                      );
                    } finally {
                      setSendingEmail(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
                >
                  <Mail size={14} />
                  {sendingEmail ? "Enviando..." : "Enviar E-mail"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {whatsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setWhatsModalOpen(false);
          }}
        >
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <MessageCircle size={18} className="text-emerald-600" />
                <h3 className="text-base font-semibold">Lembrete via WhatsApp</h3>
              </div>
              <button
                type="button"
                onClick={() => setWhatsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--muted)]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Telefone / WhatsApp *</label>
                <input
                  type="text"
                  value={whatsPhone}
                  onChange={(e) => setWhatsPhone(e.target.value)}
                  placeholder="(79) 99999-0000"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Mensagem</label>
                <textarea
                  rows={4}
                  value={whatsMessage}
                  onChange={(e) => setWhatsMessage(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setWhatsModalOpen(false)}
                  className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!whatsPhone.replace(/\D/g, "")}
                  onClick={() => {
                    const digits = whatsPhone.replace(/\D/g, "");
                    const normalized = digits.startsWith("55") ? digits : `55${digits}`;
                    const url = `https://wa.me/${normalized}?text=${encodeURIComponent(whatsMessage)}`;
                    window.open(url, "_blank", "noopener,noreferrer");
                    setWhatsModalOpen(false);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
                >
                  <MessageCircle size={14} />
                  Abrir WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
