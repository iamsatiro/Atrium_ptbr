"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  ShieldCheck,
  Trash2,
  Upload,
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
  deleteProjectFile,
  projectFileDownloadUrl,
  updateProjectFileValidation,
  uploadProjectFile,
} from "../api";
import type { ProjectFile } from "../types";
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
  files,
  onChange,
}: {
  projectId: string;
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

  const [reportFile, setReportFile] = useState<ProjectFile | null>(null);
  const [previewFile, setPreviewFile] = useState<ProjectFile | null>(null);

  const filtered = files.filter((f) => {
    const categoryOk =
      selectedCategory === "TODAS" || f.categoria === selectedCategory;
    return categoryOk && matchesSignatureFilter(f, signatureFilter);
  });

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const created = await uploadProjectFile(projectId, file, {
        categoria: uploadCategory,
        enviadoPor: uploadBy,
        exigeAssinatura,
        revisao: uploadRevisao,
        tipoDocumento: uploadTipoDocumento || undefined,
      });
      onChange([created, ...files]);
      if (exigeAssinatura && created.assinaturaValida === false) {
        toast.error(`"${created.nomeOriginal}" enviado, porém assinatura inválida.`);
      } else if (exigeAssinatura && created.assinaturaValida === null) {
        toast.success(`"${created.nomeOriginal}" enviado (validação pendente).`);
      } else {
        toast.success(`"${created.nomeOriginal}" enviado!`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha no upload");
    } finally {
      setUploading(false);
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

        <div>
          <input
            ref={fileInputRef}
            type="file"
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
            {uploading ? "Enviando e validando..." : "Selecionar e Enviar Arquivo"}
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
    </div>
  );
}
