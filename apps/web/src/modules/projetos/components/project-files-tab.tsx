"use client";

import { useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import {
  FILE_CATEGORIES,
  FILE_CATEGORY_LABELS,
  FILE_UPLOADERS,
  FILE_UPLOADER_LABELS,
  type FileCategoryValue,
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
  const [uploadCategory, setUploadCategory] = useState<FileCategoryValue>("DOCUMENTOS");
  const [uploadBy, setUploadBy] = useState<FileUploaderValue>("INTERNO");
  const [exigeAssinatura, setExigeAssinatura] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [validatingFile, setValidatingFile] = useState<ProjectFile | null>(null);
  const [valStatus, setValStatus] = useState<"pendente" | "valida" | "invalida">("pendente");
  const [valJson, setValJson] = useState("");
  const [savingVal, setSavingVal] = useState(false);

  const filtered =
    selectedCategory === "TODAS"
      ? files
      : files.filter((f) => f.categoria === selectedCategory);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const created = await uploadProjectFile(projectId, file, {
        categoria: uploadCategory,
        enviadoPor: uploadBy,
        exigeAssinatura,
      });
      onChange([created, ...files]);
      toast.success(`"${created.nomeOriginal}" enviado!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha no upload");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openValidationModal = (file: ProjectFile) => {
    setValidatingFile(file);
    if (file.assinaturaValida === true) setValStatus("valida");
    else if (file.assinaturaValida === false) setValStatus("invalida");
    else setValStatus("pendente");
    setValJson(
      file.relatorioValidacao ? JSON.stringify(file.relatorioValidacao, null, 2) : "",
    );
  };

  const handleSaveValidation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatingFile) return;

    let parsedReport: Record<string, unknown> | null = null;
    if (valJson.trim()) {
      try {
        parsedReport = JSON.parse(valJson) as Record<string, unknown>;
      } catch {
        toast.error("Relatório JSON inválido.");
        return;
      }
    }

    setSavingVal(true);
    try {
      const updated = await updateProjectFileValidation(projectId, validatingFile.id, {
        assinaturaValida:
          valStatus === "valida" ? true : valStatus === "invalida" ? false : null,
        relatorioValidacao: parsedReport,
      });
      onChange(files.map((f) => (f.id === updated.id ? updated : f)));
      toast.success("Validação atualizada!");
      setValidatingFile(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar validação");
    } finally {
      setSavingVal(false);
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

  return (
    <div className="space-y-6">
      {/* Área de Upload */}
      <div className="border border-[var(--border)] rounded-xl p-5 space-y-4 bg-[var(--muted)]/20">
        <h3 className="text-sm font-semibold">Enviar Arquivo</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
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
            {uploading ? "Enviando..." : "Selecionar e Enviar Arquivo"}
          </button>
        </div>
      </div>

      {/* Filtro por Categoria */}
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

      {/* Lista de Arquivos */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nenhum arquivo nesta categoria"
          description="Envie documentos, pranchas, ofícios ou arquivos do projeto anterior."
        />
      ) : (
        <div className="border border-[var(--border)] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--muted)]/60 border-b border-[var(--border)] text-left text-xs text-[var(--muted-foreground)]">
              <tr>
                <th className="py-3 px-4 font-medium">Arquivo</th>
                <th className="py-3 px-4 font-medium">Categoria</th>
                <th className="py-3 px-4 font-medium">Origem</th>
                <th className="py-3 px-4 font-medium">Assinatura</th>
                <th className="py-3 px-4 font-medium">Enviado em</th>
                <th className="py-3 px-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((file) => (
                <tr key={file.id} className="hover:bg-[var(--muted)]/30">
                  <td className="py-3 px-4 font-medium max-w-xs truncate">
                    {file.nomeOriginal}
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
                      {file.exigeAssinatura && (
                        <button
                          type="button"
                          onClick={() => openValidationModal(file)}
                          className="p-1.5 rounded-lg hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                          title="Validar assinatura / relatório"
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
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de Validação de Assinatura */}
      {validatingFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setValidatingFile(null);
          }}
        >
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="text-sm font-semibold truncate">
                Validação · {validatingFile.nomeOriginal}
              </h3>
              <button
                type="button"
                onClick={() => setValidatingFile(null)}
                className="p-1 rounded-lg hover:bg-[var(--muted)]"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveValidation} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Status da assinatura</label>
                <select
                  value={valStatus}
                  onChange={(e) =>
                    setValStatus(e.target.value as "pendente" | "valida" | "invalida")
                  }
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                >
                  <option value="pendente">Pendente</option>
                  <option value="valida">Válida</option>
                  <option value="invalida">Inválida</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">
                  Relatório de validação (JSON opcional)
                </label>
                <textarea
                  rows={6}
                  value={valJson}
                  onChange={(e) => setValJson(e.target.value)}
                  placeholder={'{\n  "signatario": "Eng. Responsável",\n  "validoAte": "2027-01-01"\n}'}
                  className="w-full px-3 py-2 text-xs font-mono border border-[var(--border)] rounded-lg bg-[var(--background)]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setValidatingFile(null)}
                  className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingVal}
                  className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
                >
                  {savingVal ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
