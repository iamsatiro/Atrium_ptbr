"use client";

import { useEffect, useMemo, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { projectFileDownloadUrl, projectFilePreviewUrl } from "../api";
import type { ProjectFile } from "../types";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export function PdfPreviewModal({
  projectId,
  file,
  onClose,
}: {
  projectId: string;
  file: ProjectFile;
  onClose: () => void;
}) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.1);
  const [loadError, setLoadError] = useState<string | null>(null);

  const previewSource = useMemo(
    () => ({
      url: projectFilePreviewUrl(projectId, file.id),
      withCredentials: true,
    }),
    [projectId, file.id],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Pré-visualização de ${file.nomeOriginal}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col">
        {/* Header / Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FileText size={16} className="text-[var(--primary)] shrink-0" />
            <h3 className="text-sm font-semibold truncate">{file.nomeOriginal}</h3>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              disabled={pageNumber <= 1}
              className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] disabled:opacity-40"
              aria-label="Página anterior"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="text-xs px-2 tabular-nums">
              {numPages > 0 ? `${pageNumber} / ${numPages}` : "—"}
            </span>
            <button
              type="button"
              onClick={() => setPageNumber((p) => Math.min(numPages || 1, p + 1))}
              disabled={numPages === 0 || pageNumber >= numPages}
              className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] disabled:opacity-40"
              aria-label="Próxima página"
            >
              <ChevronRight size={15} />
            </button>

            <div className="w-px h-5 bg-[var(--border)] mx-1" />

            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.5, Number((s - 0.15).toFixed(2))))}
              className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
              aria-label="Reduzir zoom"
            >
              <ZoomOut size={15} />
            </button>
            <button
              type="button"
              onClick={() => setScale(1.1)}
              className="px-2 py-1 text-xs rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] tabular-nums"
              title="Restaurar zoom"
            >
              {Math.round(scale * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2.5, Number((s + 0.15).toFixed(2))))}
              className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
              aria-label="Aumentar zoom"
            >
              <ZoomIn size={15} />
            </button>

            <div className="w-px h-5 bg-[var(--border)] mx-1" />

            <a
              href={projectFileDownloadUrl(projectId, file.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
              title="Baixar arquivo"
            >
              <Download size={14} />
              Baixar
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[var(--muted)]"
              aria-label="Fechar visualizador"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Canvas area */}
        <div className="flex-1 overflow-auto bg-[var(--muted)]/40 flex justify-center p-4">
          {loadError ? (
            <div className="m-auto text-center space-y-3 max-w-sm">
              <p className="text-sm font-medium text-red-600">
                Não foi possível renderizar o PDF inline.
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">{loadError}</p>
              <a
                href={projectFileDownloadUrl(projectId, file.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg"
              >
                <Download size={14} />
                Baixar PDF
              </a>
            </div>
          ) : (
            <Document
              file={previewSource}
              onLoadSuccess={({ numPages: total }) => {
                setNumPages(total);
                setPageNumber(1);
                setLoadError(null);
              }}
              onLoadError={(err) => {
                setLoadError(err?.message || "Erro ao carregar documento.");
              }}
              loading={
                <p className="text-sm text-[var(--muted-foreground)] m-auto">
                  Carregando documento PDF...
                </p>
              }
            >
              <Page
                pageNumber={pageNumber}
                scale={scale}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                className="shadow-md bg-white"
              />
            </Document>
          )}
        </div>
      </div>
    </div>
  );
}
