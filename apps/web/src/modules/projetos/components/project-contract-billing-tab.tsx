"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileText, Plus, Save, Trash2, Upload } from "lucide-react";
import {
  INSTALLMENT_STATUSES,
  INSTALLMENT_STATUS_LABELS,
  type InstallmentStatusValue,
} from "@atrium/shared";
import { useToast } from "@/core";
import {
  getProjectContractBilling,
  projectContractPdfUrl,
  updateProjectContractBilling,
  uploadProjectContractPdf,
} from "../api";
import type { ProjectContractBillingData } from "../types";

interface EditableInstallment {
  descricao: string;
  vencimento: string;
  valor: string;
  status: InstallmentStatusValue;
}

export function ProjectContractBillingTab({
  projectId,
  canEdit,
}: {
  projectId: string;
  canEdit: boolean;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [data, setData] = useState<ProjectContractBillingData | null>(null);

  const [valorTotal, setValorTotal] = useState("");
  const [condicoes, setCondicoes] = useState("");
  const [installments, setInstallments] = useState<EditableInstallment[]>([]);

  useEffect(() => {
    setLoading(true);
    getProjectContractBilling(projectId)
      .then((res) => {
        setData(res);
        setValorTotal(res.pagamentoValorTotal != null ? String(res.pagamentoValorTotal) : "");
        setCondicoes(res.pagamentoCondicoes ?? "");
        setInstallments(
          res.installments.map((item) => ({
            descricao: item.descricao,
            vencimento: item.vencimento ? item.vencimento.slice(0, 10) : "",
            valor: String(item.valor),
            status: item.status,
          })),
        );
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Erro ao carregar contrato e pagamento");
      })
      .finally(() => setLoading(false));
  }, [projectId, toast]);

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    try {
      const updated = await uploadProjectContractPdf(projectId, file);
      setData(updated);
      toast.success("Contrato PDF anexado com sucesso!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar PDF do contrato");
    } finally {
      setUploadingPdf(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleAddInstallment = () => {
    setInstallments((prev) => [
      ...prev,
      {
        descricao: `Parcela ${prev.length + 1}`,
        vencimento: new Date().toISOString().slice(0, 10),
        valor: "",
        status: "PENDENTE",
      },
    ]);
  };

  const handleRemoveInstallment = (index: number) => {
    setInstallments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parsedTotal = valorTotal.trim() ? Number(valorTotal.replace(",", ".")) : null;
      const updated = await updateProjectContractBilling(projectId, {
        pagamentoValorTotal: parsedTotal !== null && !Number.isNaN(parsedTotal) ? parsedTotal : null,
        pagamentoCondicoes: condicoes.trim() || null,
        installments: installments
          .filter((item) => item.descricao.trim() && item.vencimento)
          .map((item) => ({
            descricao: item.descricao.trim(),
            vencimento: item.vencimento,
            valor: Number(item.valor.replace(",", ".")) || 0,
            status: item.status,
          })),
      });
      setData(updated);
      toast.success("Contrato e condições de pagamento salvos!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar pagamento");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-sm text-[var(--muted-foreground)]">
        Carregando contrato e pagamento...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Contrato PDF */}
      <section className="border border-[var(--border)] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Contrato de Prestação de Serviços (PDF)</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Disponível para download pelo cliente no Portal do Cliente.
            </p>
          </div>
          {canEdit && (
            <div>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleUploadPdf}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPdf}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploadingPdf ? "Enviando..." : data?.hasContractPdf ? "Substituir PDF" : "Anexar PDF"}
              </button>
            </div>
          )}
        </div>

        {data?.hasContractPdf ? (
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileText className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <span className="text-sm font-medium truncate">
                {data.contratoArquivoNome ?? "contrato.pdf"}
              </span>
            </div>
            <a
              href={projectContractPdfUrl(projectId)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--primary)] text-white hover:opacity-90 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar Contrato
            </a>
          </div>
        ) : (
          <p className="text-xs text-[var(--muted-foreground)]">
            Nenhum contrato PDF anexado ainda.
          </p>
        )}
      </section>

      {/* Dinâmica de Pagamento */}
      <form onSubmit={handleSave} className="border border-[var(--border)] rounded-xl p-5 space-y-5">
        <h2 className="text-sm font-semibold">Dinâmica de Pagamento e Parcelas</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Valor Total (R$)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              disabled={!canEdit}
              value={valorTotal}
              onChange={(e) => setValorTotal(e.target.value)}
              placeholder="0,00"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] disabled:opacity-60"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Condições de Pagamento</label>
            <input
              type="text"
              disabled={!canEdit}
              value={condicoes}
              onChange={(e) => setCondicoes(e.target.value)}
              placeholder="Ex: 50% na assinatura + 50% na aprovação"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] disabled:opacity-60"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Parcelas ({installments.length})
            </h3>
            {canEdit && (
              <button
                type="button"
                onClick={handleAddInstallment}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--border)] hover:bg-[var(--muted)]"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar Parcela
              </button>
            )}
          </div>

          {installments.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)]">
              Nenhuma parcela cadastrada.
            </p>
          ) : (
            <div className="space-y-2">
              {installments.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)]"
                >
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={item.descricao}
                    onChange={(e) =>
                      setInstallments((prev) =>
                        prev.map((row, idx) =>
                          idx === index ? { ...row, descricao: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Descrição"
                    className="sm:col-span-4 px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-md bg-[var(--card)] disabled:opacity-60"
                  />
                  <input
                    type="date"
                    disabled={!canEdit}
                    value={item.vencimento}
                    onChange={(e) =>
                      setInstallments((prev) =>
                        prev.map((row, idx) =>
                          idx === index ? { ...row, vencimento: e.target.value } : row,
                        ),
                      )
                    }
                    className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-md bg-[var(--card)] disabled:opacity-60"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    disabled={!canEdit}
                    value={item.valor}
                    onChange={(e) =>
                      setInstallments((prev) =>
                        prev.map((row, idx) =>
                          idx === index ? { ...row, valor: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Valor (R$)"
                    className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-md bg-[var(--card)] disabled:opacity-60"
                  />
                  <select
                    disabled={!canEdit}
                    value={item.status}
                    onChange={(e) =>
                      setInstallments((prev) =>
                        prev.map((row, idx) =>
                          idx === index
                            ? { ...row, status: e.target.value as InstallmentStatusValue }
                            : row,
                        ),
                      )
                    }
                    className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-md bg-[var(--card)] disabled:opacity-60"
                  >
                    {INSTALLMENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {INSTALLMENT_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleRemoveInstallment(index)}
                      className="sm:col-span-1 inline-flex items-center justify-center p-1.5 text-[var(--muted-foreground)] hover:text-red-500"
                      title="Remover parcela"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {canEdit && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--primary)] text-white hover:opacity-90 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? "Salvando..." : "Salvar Pagamento"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
