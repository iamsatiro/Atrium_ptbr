"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, Upload, X } from "lucide-react";
import { useToast } from "@/core";
import { importProjectsXlsx, projectImportTemplateUrl } from "../api";
import type { ProjectImportResult } from "../types";

interface ImportProjectsModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

export function ImportProjectsModal({
  open,
  onClose,
  onImported,
}: ImportProjectsModalProps) {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ProjectImportResult | null>(null);

  if (!open) return null;

  const handleClose = () => {
    setFile(null);
    setResult(null);
    onClose();
  };

  const handleImport = async () => {
    if (!file) {
      toast.error("Selecione um arquivo .xlsx para importar.");
      return;
    }
    setUploading(true);
    try {
      const res = await importProjectsXlsx(file);
      setResult(res);
      if (res.created > 0) {
        toast.success(`${res.created} projeto(s) importado(s) com sucesso.`);
        onImported();
      } else if (res.errors.length === 0) {
        toast.success("Nenhum novo projeto criado (registros já existentes).");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao importar planilha");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={18} className="text-[var(--primary)]" />
            <h2 className="text-base font-semibold">Importar Projetos em Lote (.xlsx)</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded-lg hover:bg-[var(--muted)]"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 space-y-2">
            <p className="text-xs text-[var(--muted-foreground)]">
              Baixe a planilha modelo com as colunas esperadas e uma linha de exemplo.
            </p>
            <a
              href={projectImportTemplateUrl()}
              download="modelo-importacao-projetos.xlsx"
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium border border-[var(--border)] rounded-lg bg-[var(--background)] hover:bg-[var(--muted)] transition-colors"
            >
              <Download size={14} />
              Baixar modelo .xlsx
            </a>
          </div>

          <div className="space-y-2">
            <label htmlFor="import-proj-xlsx" className="text-xs font-medium block">
              Selecionar planilha (.xlsx)
            </label>
            <input
              id="import-proj-xlsx"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setResult(null);
              }}
              className="w-full text-xs file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[var(--border)] file:text-xs file:font-medium file:bg-[var(--muted)]/50 hover:file:bg-[var(--muted)] cursor-pointer"
            />
          </div>

          {result && (
            <div className="space-y-3 pt-2 border-t border-[var(--border)]">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg border border-[var(--border)] bg-emerald-500/10">
                  <div className="text-lg font-bold text-emerald-600">{result.created}</div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">Criados</div>
                </div>
                <div className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--muted)]/40">
                  <div className="text-lg font-bold">{result.skipped}</div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">Ignorados</div>
                </div>
                <div className="p-2.5 rounded-lg border border-[var(--border)] bg-red-500/10">
                  <div className="text-lg font-bold text-red-600">{result.errors.length}</div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">Erros</div>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="max-h-40 overflow-y-auto border border-[var(--border)] rounded-lg divide-y divide-[var(--border)] text-xs">
                  {result.errors.map((err, idx) => (
                    <div key={idx} className="px-3 py-2 flex items-start gap-2">
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-600 shrink-0">
                        Linha {err.row}
                      </span>
                      <span className="text-[var(--muted-foreground)]">{err.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg hover:bg-[var(--muted)] transition-colors"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={handleImport}
              disabled={!file || uploading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <Upload size={15} />
              {uploading ? "Importando..." : "Importar planilha"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
