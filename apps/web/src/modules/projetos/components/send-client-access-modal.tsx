"use client";

import { useEffect, useState } from "react";
import { Copy, Mail, MessageCircle, ShieldOff, X } from "lucide-react";
import { formatDate, useToast } from "@/core";
import {
  listClientPortalLinks,
  revokeClientPortalLink,
  sendClientPortalAccess,
} from "../api";
import type { ClientPortalLinkInfo, ProjectClientRef } from "../types";

export function SendClientAccessModal({
  projectId,
  client,
  canRevoke = true,
  onClose,
}: {
  projectId: string;
  client: ProjectClientRef;
  canRevoke?: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const [email, setEmail] = useState(client.responsavelEmail ?? "");
  const [phone, setPhone] = useState(client.responsavelTelefone ?? "");
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [sending, setSending] = useState<"EMAIL" | "WHATSAPP" | null>(null);
  const [links, setLinks] = useState<ClientPortalLinkInfo[]>([]);
  const [lastLinkUrl, setLastLinkUrl] = useState<string | null>(null);

  useEffect(() => {
    listClientPortalLinks(projectId)
      .then(setLinks)
      .catch(() => {
        // silent fallback
      });
  }, [projectId]);

  const handleSend = async (channel: "EMAIL" | "WHATSAPP") => {
    if (!email.trim()) {
      toast.error("Informe o e-mail do responsável do cliente.");
      return;
    }
    setSending(channel);
    try {
      const res = await sendClientPortalAccess(projectId, {
        channel,
        email: email.trim(),
        phone: phone.trim() || undefined,
        expiresInDays: Math.min(30, Math.max(1, Number(expiresInDays) || 7)),
      });
      setLastLinkUrl(res.magicLinkUrl);
      const updated = await listClientPortalLinks(projectId);
      setLinks(updated);

      if (channel === "EMAIL") {
        toast.success(
          res.emailSent
            ? `Link mágico enviado para ${res.email}`
            : `Link gerado (SMTP não configurado). Copie o link abaixo.`,
        );
      } else if (res.whatsappUrl) {
        window.open(res.whatsappUrl, "_blank", "noopener,noreferrer");
        toast.success("WhatsApp aberto com o link mágico do cliente!");
      } else {
        toast.info("Link gerado. Informe o telefone para abrir o WhatsApp diretamente.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao gerar acesso do cliente");
    } finally {
      setSending(null);
    }
  };

  const handleRevoke = async (linkId: string) => {
    try {
      await revokeClientPortalLink(projectId, linkId);
      setLinks((prev) =>
        prev.map((item) =>
          item.id === linkId ? { ...item, revokedAt: new Date().toISOString() } : item,
        ),
      );
      toast.success("Link revogado com sucesso.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao revogar link");
    }
  };

  const handleCopy = async () => {
    if (!lastLinkUrl) return;
    await navigator.clipboard.writeText(lastLinkUrl);
    toast.success("Link copiado!");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 space-y-5 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Enviar Acesso do Cliente</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Gera um Link Mágico exclusivo (validade de 7 dias, sessão de 30 dias).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">E-mail do Cliente</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="cliente@empresa.com.br"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">WhatsApp (para envio direto)</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(79) 99999-9999"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Validade do link (dias)</label>
            <input
              type="number"
              min={1}
              max={30}
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={sending !== null}
            onClick={() => handleSend("EMAIL")}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[var(--primary)] text-white hover:opacity-90 disabled:opacity-50"
          >
            <Mail className="w-4 h-4" />
            {sending === "EMAIL" ? "Enviando..." : "Enviar por E-mail"}
          </button>
          <button
            type="button"
            disabled={sending !== null}
            onClick={() => handleSend("WHATSAPP")}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <MessageCircle className="w-4 h-4" />
            {sending === "WHATSAPP" ? "Gerando..." : "Enviar por WhatsApp"}
          </button>
        </div>

        {lastLinkUrl && (
          <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/40 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Último link gerado</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-xs text-[var(--primary)] hover:underline"
              >
                <Copy className="w-3 h-3" />
                Copiar
              </button>
            </div>
            <p className="text-xs text-[var(--muted-foreground)] break-all">{lastLinkUrl}</p>
          </div>
        )}

        {links.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[var(--border)]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Links Emitidos ({links.length})
            </h3>
            <div className="max-h-40 overflow-y-auto space-y-1.5">
              {links.map((link) => {
                const revoked = Boolean(link.revokedAt);
                return (
                  <div
                    key={link.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[var(--border)] text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{link.email}</p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        Expira em {formatDate(link.expiresAt)}
                        {revoked ? " · Revogado" : ""}
                      </p>
                    </div>
                    {!revoked && canRevoke && (
                      <button
                        type="button"
                        onClick={() => handleRevoke(link.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-500/30 text-red-500 hover:bg-red-500/10 shrink-0"
                        title="Revogar acesso (LGPD)"
                      >
                        <ShieldOff className="w-3 h-3" />
                        Revogar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
