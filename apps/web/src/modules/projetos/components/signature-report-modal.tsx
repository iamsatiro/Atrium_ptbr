"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import {
  CERTIFICATE_ORIGIN_LABELS,
  REVOCATION_STATUS_LABELS,
  TIMESTAMP_STATUS_LABELS,
  isStructuredPdfReport,
  type PdfSignerReport,
} from "@atrium/shared";
import { Badge, formatDate, useToast } from "@/core";
import { revalidateProjectFile } from "../api";
import type { ProjectFile } from "../types";

function StatusBadge({ file }: { file: ProjectFile }) {
  if (file.assinaturaValida === true) {
    return (
      <Badge variant="success" className="gap-1">
        <CheckCircle2 size={12} />
        Válida
      </Badge>
    );
  }
  if (file.assinaturaValida === false) {
    return (
      <Badge variant="danger" className="gap-1">
        <XCircle size={12} />
        Inválida
      </Badge>
    );
  }
  return (
    <Badge variant="warning" className="gap-1">
      <Clock size={12} />
      Pendente
    </Badge>
  );
}

function SignerCard({ signer }: { signer: PdfSignerReport }) {
  return (
    <div className="border border-[var(--border)] rounded-lg p-4 space-y-3 bg-[var(--muted)]/15">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{signer.commonName}</p>
          {signer.document && (
            <p className="text-xs font-mono text-[var(--muted-foreground)]">
              {signer.document}
            </p>
          )}
        </div>
        <Badge variant={signer.signatureValid ? "success" : "danger"} className="shrink-0">
          {signer.signatureValid ? "Válida" : "Inválida"}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div>
          <span className="text-[var(--muted-foreground)]">Origem: </span>
          <span className="font-medium">
            {CERTIFICATE_ORIGIN_LABELS[signer.origin] ?? signer.origin}
          </span>
        </div>
        <div>
          <span className="text-[var(--muted-foreground)]">Emissor: </span>
          <span className="font-medium break-words">{signer.issuer}</span>
        </div>
        <div>
          <span className="text-[var(--muted-foreground)]">Validade: </span>
          <span className="font-medium">
            {formatDate(signer.validFrom)} até {formatDate(signer.validTo)}
          </span>
        </div>
        <div>
          <span className="text-[var(--muted-foreground)]">Integridade ByteRange / Cripto: </span>
          <span className={signer.byteRangeIntact && signer.cryptoValid ? "text-emerald-600 font-medium" : "text-red-600 font-medium"}>
            {signer.byteRangeIntact && signer.cryptoValid ? "Íntegra" : "Inválida"}
          </span>
        </div>
        <div>
          <span className="text-[var(--muted-foreground)]">Revogação (LCR/OCSP): </span>
          <span
            className={
              signer.revocationStatus === "GOOD"
                ? "text-emerald-600 font-medium"
                : signer.revocationStatus === "REVOKED"
                  ? "text-red-600 font-medium"
                  : "text-amber-600 font-medium"
            }
          >
            {REVOCATION_STATUS_LABELS[signer.revocationStatus] ?? signer.revocationStatus}
            {signer.revocationMethod ? ` (${signer.revocationMethod})` : ""}
          </span>
        </div>
        <div>
          <span className="text-[var(--muted-foreground)]">Carimbo de tempo (TSA): </span>
          {signer.origin === "GOV_BR" && signer.timestampStatus === "MISSING" ? (
            <span className="text-[var(--muted-foreground)] font-medium">
              Dispensado (padrão gov.br)
            </span>
          ) : (
            <span
              className={
                signer.timestampStatus === "VALID"
                  ? "text-emerald-600 font-medium"
                  : signer.timestampStatus === "UNAVAILABLE"
                    ? "text-amber-600 font-medium"
                    : "text-red-600 font-medium"
              }
            >
              {TIMESTAMP_STATUS_LABELS[signer.timestampStatus] ?? signer.timestampStatus}
              {signer.timestampTime ? ` · ${formatDate(signer.timestampTime)}` : ""}
            </span>
          )}
        </div>
      </div>

      {signer.errors.length > 0 && (
        <ul className="space-y-1 pt-2 border-t border-[var(--border)]">
          {signer.errors.map((err, i) => (
            <li key={`${err.code}-${i}`} className="text-xs text-red-600 flex items-start gap-1.5">
              <AlertTriangle size={13} className="shrink-0 mt-0.5" />
              <span>
                <span className="font-mono text-[11px]">{err.code}</span>: {err.message}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SignatureReportModal({
  projectId,
  file,
  onClose,
  onUpdated,
}: {
  projectId: string;
  file: ProjectFile;
  onClose: () => void;
  onUpdated: (updated: ProjectFile) => void;
}) {
  const toast = useToast();
  const [revalidating, setRevalidating] = useState(false);

  const report = isStructuredPdfReport(file.relatorioValidacao)
    ? file.relatorioValidacao
    : null;

  const handleRevalidate = async () => {
    setRevalidating(true);
    try {
      const updated = await revalidateProjectFile(projectId, file.id);
      onUpdated(updated);
      toast.success("Validação atualizada com sucesso!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao revalidar assinatura");
    } finally {
      setRevalidating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Relatório de validação de ${file.nomeOriginal}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[var(--border)] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck size={18} className="text-[var(--primary)] shrink-0" />
            <h3 className="text-sm font-semibold truncate">
              Validação de Assinatura · {file.nomeOriginal}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StatusBadge file={file} />
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-[var(--muted)]"
              aria-label="Fechar relatório"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {!report ? (
            <div className="border border-amber-500/30 bg-amber-500/10 rounded-lg p-4 text-sm text-amber-700 dark:text-amber-300 space-y-1">
              <p className="font-medium flex items-center gap-2">
                <AlertTriangle size={16} />
                Relatório legado ou verificação pendente
              </p>
              <p className="text-xs">
                Este arquivo ainda não possui um relatório criptográfico automático no formato v1.
                Acione <strong>Revalidar assinatura</strong> para executar a verificação estrita online.
              </p>
            </div>
          ) : (
            <>
              <div className="border border-[var(--border)] rounded-lg p-4 space-y-2 bg-[var(--muted)]/20">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]">
                  <span>
                    Modo: <strong className="text-[var(--foreground)]">Estrito Online (LCR/OCSP + TSA)</strong>
                  </span>
                  <span>
                    Verificado em:{" "}
                    <strong className="text-[var(--foreground)]">
                      {new Date(report.checkedAt).toLocaleString("pt-BR")}
                    </strong>{" "}
                    ({report.durationMs} ms)
                  </span>
                </div>
                <p className="text-sm">{report.summary}</p>
                {report.errorCode && (
                  <p className="text-xs font-mono text-red-600">Código: {report.errorCode}</p>
                )}
              </div>

              {report.signers.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                    Signatários ({report.validSignatures}/{report.totalSignatures} válidos)
                  </h4>
                  {report.signers.map((signer) => (
                    <SignerCard key={signer.index} signer={signer} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-6 py-4 border-t border-[var(--border)] shrink-0">
          <p className="text-[11px] text-[var(--muted-foreground)]">
            Resultado somente leitura definido pela verificação criptográfica.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={revalidating}
              onClick={handleRevalidate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              <RefreshCw size={14} className={revalidating ? "animate-spin" : ""} />
              {revalidating ? "Revalidando..." : "Revalidar assinatura"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg hover:bg-[var(--muted)]"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
